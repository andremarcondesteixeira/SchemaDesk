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
      // Absorb anti-aliasing noise without hiding real layout changes
      maxDiffPixelRatio: 0.01,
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
