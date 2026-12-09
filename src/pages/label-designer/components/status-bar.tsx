import React from 'react';

interface StatusBarProps {
  ready?: boolean;
  documentLabel: string;
  snapGrid: boolean;
  selectedCount: number;
  zoom: number;
  version: string;
  agentDraftAppliedAt?: string | null;
  agentChannelId?: string;
  onOpenMcpChannel?: () => void;
}

export const APP_VERSION = 'v2.0.0';

const formatMm = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ','));

export const StatusBar: React.FC<StatusBarProps> = ({
  ready = true,
  documentLabel,
  snapGrid,
  selectedCount,
  zoom,
  version,
  agentDraftAppliedAt,
  agentChannelId = '',
  onOpenMcpChannel,
}) => (
  <footer className="flex h-7 w-full shrink-0 items-center gap-2 border-t border-ink-200 bg-ink-0 px-4" aria-label="Status aplikasi">
    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${ready ? 'bg-success-500' : 'bg-warning-500'}`} aria-hidden="true" />
    <span className="shrink-0 font-ui text-[11px] font-semibold leading-none text-ink-600">{ready ? 'Siap' : 'Memproses'}</span>
    <span className="h-3 w-px shrink-0 bg-ink-200" aria-hidden="true" />
    <span className="min-w-0 truncate font-num text-[11px] leading-none text-ink-400">{documentLabel}</span>
    <span className="min-w-2 flex-1" />
    {selectedCount > 0 && <span className="shrink-0 font-num text-[11px] leading-none text-ink-400">{selectedCount} elemen terpilih</span>}
    <span className="shrink-0 font-num text-[11px] leading-none text-ink-400">Zoom {Math.round(zoom * 100)}%</span>
    <span className="shrink-0 font-num text-[11px] leading-none text-ink-400">{snapGrid ? 'Snap 0,5 mm' : 'Snap mati'}</span>
    {agentChannelId && onOpenMcpChannel ? (
      <button
        type="button"
        onClick={onOpenMcpChannel}
        className="shrink-0 font-ui text-[11px] leading-none text-brand-600 underline-offset-2 hover:underline"
        title="Salin channel ke .cursor/mcp.json"
      >
        MCP channel
      </button>
    ) : null}
    {agentDraftAppliedAt ? (
      <span className="shrink-0 font-ui text-[11px] leading-none text-success-600" title={agentDraftAppliedAt}>
        Layout agent diterapkan
      </span>
    ) : (
      <span className="shrink-0 font-ui text-[11px] leading-none text-ink-400">Tersimpan otomatis</span>
    )}
    <span className="h-3 w-px shrink-0 bg-ink-200" aria-hidden="true" />
    <span className="shrink-0 font-num text-[11px] leading-none text-ink-400">{version}</span>
  </footer>
);

export const statusDocumentLabel = (widthMm: number, heightMm: number): string => `Paper ${formatMm(widthMm)} × ${formatMm(heightMm)} mm · 300 DPI`;
