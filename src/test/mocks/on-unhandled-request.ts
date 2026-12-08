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

const isViteDevModuleRequest = (request: Request): boolean => {
  try {
    const url = new URL(request.url);
    const { pathname, search } = url;
    if (pathname.startsWith('/@') || pathname.startsWith('/src/') || pathname.includes('/@fs/')) {
      return true;
    }
    if (pathname.startsWith('/assets/') && /\.(?:js|mjs|css)(?:\?|$)/i.test(pathname)) {
      return true;
    }
    if (/\.(?:tsx?|jsx?|mjs|cjs)(?:\?|$)/i.test(pathname + search)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
};

const isStaticAssetRequest = (request: Request): boolean => {
  try {
    const { pathname } = new URL(request.url);
    return (
      isViteDevModuleRequest(request) ||
      pathname.includes('/node_modules/') ||
      /\.(?:woff2?|ttf|otf|eot|png|jpe?g|gif|webp|svg|css|ico)(?:\?|$)/i.test(pathname)
    );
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
