import { defineConfig, devices } from '@playwright/test';

// The prototype is a single static file; tests load it from disk (see tests/helpers.ts).
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  use: {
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
