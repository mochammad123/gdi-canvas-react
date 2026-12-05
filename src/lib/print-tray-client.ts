import type { LabelTemplate } from '../pages/label-designer/types';

export const DEFAULT_PRINT_TRAY_PORT = 8367;
export const DEFAULT_PRINT_TRAY_BASE_URL = `http://127.0.0.1:${DEFAULT_PRINT_TRAY_PORT}`;

export type TrayApiEnvelope<T> = {
  success: boolean;
  message: string;
  result: T;
};

export type TrayStatus = {
  status: string;
  service: string;
  version: string;
  build_environment: string;
  default_printer: string;
  port: number;
  configured_port?: number;
};

export type TrayDiscovery = {
  baseUrl: string;
  port: number;
  version: string;
  defaultPrinter: string;
  buildEnvironment: string;
};

export type TrayPrintPayload = {
  template_name: string;
  template_json?: LabelTemplate;
  printer_name?: string;
  mode?: 'label' | 'receipt';
  data: Record<string, unknown>[];
};

export type PreviewDocumentResult = {
  pages: string[];
};

const parseEnvelope = async <T>(res: Response): Promise<T> => {
  const data = (await res.json()) as TrayApiEnvelope<T>;
  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Tray merespon status ${res.status}`);
  }
  return data.result;
};

export const discoverPrintTray = async (baseUrl = DEFAULT_PRINT_TRAY_BASE_URL): Promise<TrayDiscovery> => {
  const status = await fetchTrayStatus(baseUrl);
  return {
    baseUrl: baseUrl.replace(/\/$/, ''),
    port: status.port ?? DEFAULT_PRINT_TRAY_PORT,
    version: status.version,
    defaultPrinter: status.default_printer,
    buildEnvironment: status.build_environment,
  };
};

export const fetchTrayStatus = async (baseUrl = DEFAULT_PRINT_TRAY_BASE_URL): Promise<TrayStatus> => {
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/status`, { method: 'GET' });
  return parseEnvelope<TrayStatus>(res);
};

export type PrinterListResult = {
  default: string;
  printers: string[];
};

export const fetchPrinters = async (baseUrl: string): Promise<PrinterListResult> => {
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/printers`, { method: 'GET' });
  return parseEnvelope<PrinterListResult>(res);
};

export const previewWithTray = async (payload: TrayPrintPayload, baseUrl: string): Promise<string[]> => {
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await parseEnvelope<PreviewDocumentResult[]>(res);
  const pages: string[] = [];
  for (const doc of result ?? []) {
    if (doc?.pages?.length) pages.push(...doc.pages);
  }
  return pages;
};

export const printWithTray = async (payload: TrayPrintPayload, baseUrl: string): Promise<TrayApiEnvelope<unknown>> => {
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/print`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as TrayApiEnvelope<unknown>;
  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Gagal mencetak (${res.status})`);
  }
  return data;
};
