import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ModalShell } from '../ui/modal-shell';
import { Button } from '../ui';
import { buildMcpHeadersSnippet, regenerateAgentChannelId } from '../utils/agent-channel';
import { copyToClipboard, selectEditableField } from '../utils/copy-text';

type AgentChannelMcpPanelProps = {
  open: boolean;
  channelId: string;
  onDismiss: () => void;
  onChannelChange: (nextId: string) => void;
};

const READONLY_FIELD_CLASS =
  'mt-3 w-full resize-none rounded-control border border-ink-200 bg-ink-25 p-2 font-mono text-[11px] text-ink-800 outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400';

export const AgentChannelMcpPanel: React.FC<AgentChannelMcpPanelProps> = ({ open, channelId, onDismiss, onChannelChange }) => {
  const channelRef = useRef<HTMLTextAreaElement>(null);
  const headersRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<'id' | 'headers' | null>(null);
  const [manualHint, setManualHint] = useState(false);

  const handleCopy = useCallback(async (kind: 'id' | 'headers', text: string) => {
    const fieldRef = kind === 'id' ? channelRef : headersRef;
    const ok = await copyToClipboard(text);
    if (ok) {
      setManualHint(false);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
      return;
    }
    selectEditableField(fieldRef.current);
    setManualHint(true);
    setCopied(null);
  }, []);

  const handleRegenerate = useCallback(async () => {
    if (
      !window.confirm('Buat channel MCP baru? Mirror server untuk channel lama tidak dipakai designer ini lagi. Update .cursor/mcp.json setelahnya.')
    ) {
      return;
    }
    onChannelChange(regenerateAgentChannelId());
  }, [onChannelChange]);

  const headersSnippet = buildMcpHeadersSnippet(channelId);

  return (
    <ModalShell open={open} onDismiss={onDismiss} ariaLabel="Channel MCP" panelClassName="max-w-lg w-full p-5">
      <h2 className="font-ui text-base font-semibold text-ink-900">Channel MCP</h2>
      <p className="mt-2 font-ui text-[13px] leading-snug text-ink-600">
        Salin ID ini ke header <code className="text-ink-800">X-Channel</code> di <code className="text-ink-800">.cursor/mcp.json</code>. Agent dan
        designer harus memakai channel yang sama.
      </p>
      {manualHint ? (
        <p className="mt-2 font-ui text-[12px] font-semibold text-warning-500">
          Clipboard diblokir di HTTP — teks sudah terpilih, tekan Ctrl+C (atau tap lama → Salin di HP).
        </p>
      ) : null}
      <textarea
        ref={channelRef}
        readOnly
        rows={2}
        value={channelId}
        aria-label="Channel MCP UUID"
        className={READONLY_FIELD_CLASS}
        onFocus={(e) => e.target.select()}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => void handleCopy('id', channelId)}>
          {copied === 'id' ? 'Tersalin' : 'Salin channel'}
        </Button>
        <Button variant="primary" size="sm" onClick={() => void handleCopy('headers', headersSnippet)}>
          {copied === 'headers' ? 'Tersalin' : 'Salin cuplikan headers'}
        </Button>
        <Button variant="outline" size="sm" onClick={() => void handleRegenerate()}>
          Channel baru
        </Button>
      </div>
      <p className="mt-3 font-ui text-[12px] text-ink-500">
        Cuplikan headers (gabungkan dengan <code>Authorization</code> yang sudah ada):
      </p>
      <textarea
        ref={headersRef}
        readOnly
        rows={4}
        value={headersSnippet}
        aria-label="Cuplikan headers MCP"
        className={READONLY_FIELD_CLASS}
        onFocus={(e) => e.target.select()}
      />
      <p className="mt-4 font-ui text-[12px] text-ink-500">
        <Link to="/docs" className="font-semibold text-brand-600 hover:underline" onClick={onDismiss}>
          Panduan MCP
        </Link>
      </p>
    </ModalShell>
  );
};
