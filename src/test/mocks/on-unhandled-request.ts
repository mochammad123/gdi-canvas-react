import { DEFAULT_PRINT_TRAY_PORT } from '@/lib/print-tray-client';
import type { UnhandledRequestCallback } from 'msw';

/** Request ke GO Knitto Print Tray — harus ke native exe, bukan di-mock MSW. */
export const isPrintTrayRequest = (request: Request): boolean => {
  try {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    if (host !== '127.0.0.1' && host !== 'localhost') {
      return false;
    }
    const port = url.port || (url.protocol === 'https:' ? '443' : '80');
    return port === String(DEFAULT_PRINT_TRAY_PORT);
  } catch {
    return false;
  }
};

/** MSW dev/test: error pada API yang tidak di-mock, kecuali Print Tray lokal. */
export const onUnhandledRequest: UnhandledRequestCallback = (request, print) => {
  if (isPrintTrayRequest(request)) {
    return;
  }
  print.error();
};
