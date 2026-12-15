import { defineConfig, devices } from '@playwright/test';
import { PORT } from './vite.config';

const BASE_URL = `http://127.0.0.1:${PORT}`;

// The tests run against the Vite dev server. Playwright starts it,
// or reuses one you already have running (npm start).
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  webServer: {
    command: 'npx vite',
    url: `${BASE_URL}/prototype.html`,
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
      // No color tolerance either: the default threshold (0.2) let a pixel go from
      // white to the light gray of a selected row (#e6e6e6) unnoticed.
      threshold: 0,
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
