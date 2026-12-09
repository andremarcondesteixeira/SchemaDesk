import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

// The prototype uses ES modules, which browsers only load over HTTP, so the tests
// run against serve.mjs. Playwright starts it, or reuses one you already have running.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  webServer: {
    command: 'node serve.mjs',
    url: `${BASE_URL}/prototype.html`,
    env: { PORT: String(PORT) },
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  expect: {
    toHaveScreenshot: {
      // No pixel tolerance: rendering is deterministic on one machine, and a ratio
      // (e.g. 1%) let a 4px layout shift pass on full-page screenshots.
      animations: 'disabled',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1200, height: 700 } },
    },
  ],
});
