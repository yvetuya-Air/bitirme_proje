import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1';

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, host, () => resolve(server));
  });
}

const folder = await mkdtemp(join(tmpdir(), 'behaviorguard-e2e-'));
try {
  const backend = await reservePort();
  let frontend;
  let apiPort;
  let webPort;
  try {
    frontend = await reservePort();
    apiPort = backend.address().port;
    webPort = frontend.address().port;
  } finally {
    await Promise.all([backend, frontend].filter(Boolean).map(server =>
      new Promise(resolve => server.close(resolve))
    ));
  }
  const database = join(folder, 'test.db');
  const child = spawn(process.execPath, [
    fileURLToPath(new URL('../node_modules/@playwright/test/cli.js', import.meta.url)),
    'test', ...process.argv.slice(2),
  ], {
    stdio: 'inherit',
    env: {
      ...process.env,
      BG_E2E_DATABASE: database,
      BG_E2E_VITE_CACHE: join(folder, 'vite-cache'),
      BG_E2E_API_URL: `http://${host}:${apiPort}`,
      BG_E2E_WEB_URL: `http://${host}:${webPort}`,
      BG_E2E_JWT_SECRET: randomBytes(32).toString('hex'),
    },
  });
  process.exitCode = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', code => resolve(code ?? 1));
  });
} finally {
  await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
