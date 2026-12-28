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
