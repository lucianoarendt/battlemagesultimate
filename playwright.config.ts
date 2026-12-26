import { defineConfig } from '@playwright/test';

// Usa o Edge que já vem no Windows; em outro sistema: E2E_CHANNEL=chrome.
const channel = process.env['E2E_CHANNEL'] ?? 'msedge', port = Number(process.env['E2E_PORT'] ?? 8790);
export default defineConfig({
  testDir: 'e2e', fullyParallel: true, workers: 3, timeout: 240_000, retries: 0,
  expect: { timeout: 15_000 },
  use: { baseURL: `http://localhost:${port}`, channel, trace: 'off', viewport: { width: 1280, height: 720 } },
  webServer: {
    // A telemetria local do wrangler engasga com quatro partidas ao mesmo tempo e derruba conexões.
    env: { X_LOCAL_OBSERVABILITY: 'false' },
    command: `node node_modules/wrangler/bin/wrangler.js dev -c apps/server/wrangler.jsonc --port ${port} --inspector-port ${port + 541} --persist-to .wrangler/e2e-${port} --show-interactive-dev-session=false --log-level warn`,
    url: `http://localhost:${port}/api/health`, reuseExistingServer: false, timeout: 60_000,
  },
});
