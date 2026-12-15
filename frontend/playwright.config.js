import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const { BG_E2E_DATABASE: database, BG_E2E_API_URL: api, BG_E2E_WEB_URL: web,
  BG_E2E_JWT_SECRET: secret, BG_E2E_BROWSER: browser } = process.env;

if (!database || !api || !web || !secret) {
  throw new Error('Run npm run test:e2e to provision the isolated test environment.');
}

const python = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 150_000,
  use: {
    baseURL: web,
    channel: browser || undefined,
    viewport: { width: 1366, height: 1000 },
  },
  webServer: [
    {
      command: `"${python}" -m uvicorn app.main:app --host 127.0.0.1 --port ${new URL(api).port}`,
      cwd: fileURLToPath(new URL('../backend/', import.meta.url)),
      env: {
        DATABASE_URL: `sqlite:///${database.replaceAll('\\', '/')}`,
        JWT_SECRET: secret,
        CORS_ORIGINS: web,
        PILOT_CONTACT: 'Synthetic test contact',
        PILOT_RETENTION: 'Synthetic test retention',
        PILOT_DATA_ACCESS: 'Synthetic test roles',
        PILOT_BACKUPS_EXPORTS: 'Synthetic test policy',
        PILOT_INSTITUTIONAL_REFERENCE: 'Synthetic test only',
        PILOT_INSTITUTIONALLY_VALIDATED: 'true',
      },
      url: api + '/health',
      reuseExistingServer: false,
    },
    {
      command: `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${new URL(web).port} --strictPort`,
      env: { VITE_API_URL: api },
      url: web,
      reuseExistingServer: false,
    },
  ],
});
