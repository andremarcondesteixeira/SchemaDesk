import { defineConfig, devices } from '@playwright/test';
import { PORT } from './vite.config';

const BASE_URL = `http://127.0.0.1:${PORT}`;

// The tests run against the Vite dev server. Playwright starts it,
// or reuses one you already have running (npm start).
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  // A test.only left in by mistake must not let the rest of the suite go unrun where nobody is watching
  forbidOnly: !!process.env.CI,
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
      // Almost no color tolerance: the default threshold (0.2) let a pixel go from
      // white to the light gray of a selected row (#e6e6e6) unnoticed.
      // 0.04 lets a pixel differ by about 10 of 255 brightness levels. That absorbs anti-aliasing
      // noise (Chrome draws the edge of a shape slightly differently when it repaints only part
      // of the page; up to 7 levels seen), and still catches the faintest color the UI uses on
      // purpose: the hover background (#f2f2f2), 13 levels away from white.
      threshold: 0.04,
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
