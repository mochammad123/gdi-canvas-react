import type { LabelTemplate } from '../pages/label-designer/types';
import {
  DEFAULT_PRINT_TRAY_BASE_URL,
  fetchPrinters,
  fetchTrayStatus,
  previewWithTray,
  printWithTray,
  type TrayApiEnvelope,
} from './print-tray-client';

export {
  DEFAULT_PRINT_TRAY_BASE_URL,
  DEFAULT_PRINT_TRAY_PORT,
  discoverPrintTray,
  fetchPrinters,
  fetchTrayStatus,
  previewWithTray,
  printWithTray,
  type PreviewDocumentResult,
  type PrinterListResult,
  type TrayApiEnvelope,
  type TrayDiscovery,
  type TrayPrintPayload,
  type TrayStatus,
} from './print-tray-client';

/** @deprecated Pakai DEFAULT_PRINT_TRAY_BASE_URL. */
export const DEFAULT_PRINT_SERVER_URL = DEFAULT_PRINT_TRAY_BASE_URL;

export interface APIResponse<T = unknown> {
  message: string;
  result: T;
}

export interface PrintLabelPayload {
  templateName: string;
  templateJson?: LabelTemplate;
  printerName?: string;
  mode?: 'label' | 'receipt';
  data?: Record<string, unknown>[];
}

export type PrintResponse = APIResponse<null | unknown>;

export interface PrinterListData {
  default: string;
  printers: string[];
}

export type PrinterListResponse = PrinterListData;

export interface ServerStatusData {
  status: string;
  service: string;
  default_printer: string;
  templates: string[];
  endpoints?: string[];
}

export type ServerStatusResponse = ServerStatusData;

export const checkPrintServer = async (baseUrl = DEFAULT_PRINT_TRAY_BASE_URL): Promise<ServerStatusData> => {
  const status = await fetchTrayStatus(baseUrl);
  return { status: status.status, service: status.service, default_printer: status.default_printer, templates: [] };
};

export const getInstalledPrinters = async (baseUrl = DEFAULT_PRINT_TRAY_BASE_URL): Promise<PrinterListData> => fetchPrinters(baseUrl);

const toTrayPayload = (payload: PrintLabelPayload) => ({
  template_name: payload.templateName,
  template_json: payload.templateJson,
  printer_name: payload.printerName,
  mode: payload.mode,
  data: payload.data ?? [{}],
});

export async function printLabel(payload: PrintLabelPayload, baseUrl = DEFAULT_PRINT_TRAY_BASE_URL): Promise<APIResponse<unknown>> {
  const data: TrayApiEnvelope<unknown> = await printWithTray(toTrayPayload(payload), baseUrl);
  return { message: data.message, result: data.result };
}

export async function previewLabel(payload: PrintLabelPayload, baseUrl = DEFAULT_PRINT_TRAY_BASE_URL): Promise<string[]> {
  return previewWithTray(toTrayPayload(payload), baseUrl);
}

export const previewDocument = previewLabel;
export type PrintDocumentPayload = PrintLabelPayload;
export const printDocument = printLabel;
