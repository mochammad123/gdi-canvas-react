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

const isStaticAssetRequest = (request: Request): boolean => {
  try {
    const { pathname } = new URL(request.url);
    return pathname.includes('/node_modules/') || /\.(?:woff2?|ttf|otf|eot|png|jpe?g|gif|webp|svg|css|ico)(?:\?|$)/i.test(pathname);
  } catch {
    return false;
  }
};

/** MSW dev/test: error pada API yang tidak di-mock; bypass Print Tray & aset statis. */
export const onUnhandledRequest: UnhandledRequestCallback = (request, print) => {
  if (isPrintTrayRequest(request) || isStaticAssetRequest(request)) {
    return;
  }
  print.error();
};
