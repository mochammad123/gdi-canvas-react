import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { createServer } from './create-server.ts';
import { assertValidChannelId, readChannelIdHeader } from './lib/canvas-paths.ts';
import { parseLayoutLibraryBody, writeLayoutLibrary } from './lib/layout-library.ts';

const MCP_HTTP_TOKEN = process.env.MCP_HTTP_TOKEN;
if (!MCP_HTTP_TOKEN) {
  console.error('MCP_HTTP_TOKEN is required');
  process.exit(1);
}

const MCP_LAYOUT_SYNC_TOKEN = process.env.MCP_LAYOUT_SYNC_TOKEN?.trim() || MCP_HTTP_TOKEN;

const HOST = process.env.MCP_HTTP_HOST ?? '0.0.0.0';
const PORT = Number(process.env.MCP_HTTP_PORT ?? 8787);

const DEFAULT_CORS_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'];

const corsOrigins = new Set([
  ...DEFAULT_CORS_ORIGINS,
  ...(process.env.MCP_CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
]);

const MAX_LAYOUT_LIBRARY_BYTES = 5 * 1024 * 1024;

type Session = { transport: StreamableHTTPServerTransport; channelId?: string };

const sessions = new Map<string, Session>();

const requireBearer =
  (token: string) =>
  (req: Request, res: Response, next: () => void): void => {
    const auth = req.headers.authorization;
    if (auth !== `Bearer ${token}`) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    next();
  };

const applyCors = (req: Request, res: Response): boolean => {
  const origin = req.headers.origin;
  if (origin && corsOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Channel');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
};

const syncCorsMiddleware = (req: Request, res: Response, next: () => void): void => {
  if (applyCors(req, res)) return;
  next();
};

const writeLayoutLibraryForChannel = (req: Request, res: Response, channelId: string): void => {
  const lengthHeader = req.headers['content-length'];
  const length = typeof lengthHeader === 'string' ? Number(lengthHeader) : 0;
  if (length > MAX_LAYOUT_LIBRARY_BYTES) {
    res.status(413).json({ error: 'Payload too large' });
    return;
  }

  const envelope = parseLayoutLibraryBody(req.body);
  if (!envelope) {
    res.status(400).json({ error: 'Invalid layout library envelope' });
    return;
  }

  try {
    writeLayoutLibrary(envelope, channelId);
    res.json({ ok: true, syncId: envelope.syncId, updatedAt: envelope.updatedAt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to write layout library' });
  }
};

const app = createMcpExpressApp({ host: HOST });

app.use('/agent/layout-library', syncCorsMiddleware);
app.post('/agent/layout-library', (_req, res) => {
  res.status(410).json({
    error: 'Deprecated. Use POST /agent/channels/{channelId}/layout-library',
  });
});

app.use('/agent/channels', syncCorsMiddleware);
app.post('/agent/channels/:channelId/layout-library', requireBearer(MCP_LAYOUT_SYNC_TOKEN), (req, res) => {
  let channelId: string;
  try {
    channelId = assertValidChannelId(req.params.channelId ?? '');
  } catch {
    res.status(400).json({ error: 'Invalid channel id' });
    return;
  }
  writeLayoutLibraryForChannel(req, res, channelId);
});

app.use('/mcp', requireBearer(MCP_HTTP_TOKEN));

const applySessionChannel = (req: Request, session: Session): void => {
  const channelId = readChannelIdHeader(req.headers);
  if (channelId) session.channelId = channelId;
};

const handleMcpPost = async (req: Request, res: Response): Promise<void> => {
  try {
    const sessionIdHeader = req.headers['mcp-session-id'];
    const sessionId = typeof sessionIdHeader === 'string' ? sessionIdHeader : undefined;
    const existing = sessionId ? sessions.get(sessionId) : undefined;

    if (existing) {
      applySessionChannel(req, existing);
      await existing.transport.handleRequest(req, res, req.body);
      return;
    }

    if (!sessionId && isInitializeRequest(req.body)) {
      let sessionEntry!: Session;
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (sid) => {
          sessions.set(sid, sessionEntry);
        },
      });
      sessionEntry = {
        transport,
        channelId: readChannelIdHeader(req.headers),
      };

      transport.onclose = () => {
        const sid = transport.sessionId;
        if (sid) sessions.delete(sid);
      };

      const server = createServer(() => sessionEntry.channelId);
      await server.connect(transport);
      applySessionChannel(req, sessionEntry);
      await transport.handleRequest(req, res, req.body);

      if (!transport.sessionId) await transport.close();
      return;
    }

    if (sessionId) {
      res.status(404).json({
        jsonrpc: '2.0',
        error: { code: -32001, message: 'Session not found' },
        id: null,
      });
      return;
    }

    res.status(400).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Bad Request: No valid session ID provided' },
      id: null,
    });
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal server error' },
        id: null,
      });
    }
  }
};

app.post('/mcp', handleMcpPost);

app.get('/mcp', async (req, res) => {
  const sessionIdHeader = req.headers['mcp-session-id'];
  const sessionId = typeof sessionIdHeader === 'string' ? sessionIdHeader : undefined;
  if (!sessionId) {
    res.status(400).send('Missing session ID');
    return;
  }
  const session = sessions.get(sessionId);
  if (!session) {
    res.status(404).json({
      jsonrpc: '2.0',
      error: { code: -32001, message: 'Session not found' },
      id: null,
    });
    return;
  }
  applySessionChannel(req, session);
  await session.transport.handleRequest(req, res);
});

app.listen(PORT, HOST, () => {
  console.error(`MCP HTTP listening on http://${HOST}:${PORT}/mcp`);
});

process.on('SIGINT', async () => {
  for (const { transport } of sessions.values()) {
    await transport.close();
  }
  sessions.clear();
  process.exit(0);
});
