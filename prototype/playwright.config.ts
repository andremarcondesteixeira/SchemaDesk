import { defineConfig, devices } from '@playwright/test';

// The prototype is a single static file; tests load it from disk (see tests/helpers.ts).
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  use: {
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
