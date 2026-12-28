/**
 * The configuration of Playwright, which runs the acceptance tests (tests/) in a real browser.
 * Playwright starts the Vite dev server, or reuses one already running (npm start).
 */
import { defineConfig, devices } from '@playwright/test';
import { DEV_SERVER_URL } from './vite.config';

export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    // A test.only left in by mistake must not let the rest of the suite go unrun
    forbidOnly: true,
    reporter: 'list',
    expect: {
        // A snapshot must see a light grey panel on a white page: the default tolerance of 0.2 for each pixel
        // takes #f3f3f3 for white. The baselines are made and compared on one machine, so no pixel may differ.
        toHaveScreenshot: { threshold: 0, maxDiffPixels: 0 },
    },
    webServer: {
        command: 'npx vite',
        url: DEV_SERVER_URL,
        reuseExistingServer: true,
    },
    use: {
        baseURL: DEV_SERVER_URL,
        trace: 'retain-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'], viewport: { width: 1200, height: 700 } },
        },
    ],
});
