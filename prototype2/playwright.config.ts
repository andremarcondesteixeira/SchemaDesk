/**
 * The configuration of Playwright, which runs the acceptance tests (tests/) in a real browser.
 * Playwright starts the Vite dev server, or reuses one already running (npm start).
 */
import { defineConfig, devices } from '@playwright/test';
import { DEV_SERVER_PORT } from './vite.config';

const BASE_URL = `http://127.0.0.1:${DEV_SERVER_PORT}`;

export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    // A test.only left in by mistake must not let the rest of the suite go unrun
    forbidOnly: true,
    reporter: 'list',
    webServer: {
        command: 'npx vite',
        url: BASE_URL,
        reuseExistingServer: true,
    },
    use: {
        baseURL: BASE_URL,
        trace: 'retain-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'], viewport: { width: 1200, height: 700 } },
        },
    ],
});
