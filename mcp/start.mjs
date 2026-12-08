/**
 * Entry untuk Cursor MCP: proses spawn Cursor sering tidak punya pnpm di PATH (Windows).
 * Jalankan: node gdi-canvas-react/mcp/start.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const entry = path.join(root, 'src', 'http-server.ts');

const child = spawn(process.execPath, [tsxCli, entry], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});