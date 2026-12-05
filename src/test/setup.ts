import '../../src/styles/main.css';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '@/test/mocks/browser';
import { onUnhandledRequest } from '@/test/mocks/on-unhandled-request';

const isVitestBrowser = typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

if (isVitestBrowser) {
  beforeAll(async () => {
    await server.start({ onUnhandledRequest });
  });
  afterEach(() => server.resetHandlers());
  afterAll(async () => {
    await server.stop();
  });
}
