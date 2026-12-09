import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const MAX_BODY_BYTES = 5 * 1024 * 1024;
const CHANNEL_SYNC_RE = /^\/agent\/channels\/([^/]+)\/layout-library\/?$/;

export const agentLayoutSyncPlugin = (): Plugin => ({
  name: 'agent-layout-sync',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.method !== 'POST' || !req.url) {
        next();
        return;
      }

      if (req.url === '/agent/layout-library' || req.url.startsWith('/agent/layout-library?')) {
        res.statusCode = 410;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Deprecated. Use POST /agent/channels/{channelId}/layout-library' }));
        return;
      }

      const match = req.url.split('?')[0]?.match(CHANNEL_SYNC_RE);
      if (!match) {
        next();
        return;
      }
      const channelId = decodeURIComponent(match[1] ?? '');
      if (!channelId || channelId.includes('..')) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Invalid channel id' }));
        return;
      }

      const chunks: Buffer[] = [];
      let size = 0;

      req.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          res.statusCode = 413;
          res.end(JSON.stringify({ error: 'Payload too large' }));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });

      req.on('end', () => {
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (!body || !Array.isArray(body.layouts)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Invalid layout library envelope' }));
            return;
          }
          const outPath = path.join(server.config.root, 'public', 'agent', 'channels', channelId, 'layout-library.json');
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, `${JSON.stringify(body, null, 2)}\n`, 'utf8');
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true }));
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Failed to write layout library' }));
        }
      });
    });
  },
});
