import '../../src/styles/main.css';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '@/test/mocks/browser';

const isVitestBrowser = typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

if (isVitestBrowser) {
  beforeAll(async () => {
    await server.start({
      onUnhandledRequest: 'error',
    });
  });
  afterEach(() => server.resetHandlers());
  afterAll(async () => {
    await server.stop();
  });
}
