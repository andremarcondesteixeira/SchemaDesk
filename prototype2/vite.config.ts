/**
 * The configuration of Vite (the dev server and the build) and of Vitest (the integration and unit tests).
 *
 * JSX is compiled by Vite's own transform (Oxc), without React's Vite plugin: that plugin writes an inline
 * script into the page for hot reloading, which the page's Content-Security-Policy refuses (T-9).
 */
import { defineConfig } from 'vitest/config';

/**
 * Where the dev server listens. The acceptance tests (playwright.config.ts) open the page there.
 * 127.0.0.1 rather than localhost, which may resolve to IPv6 on Windows.
 */
export const DEV_SERVER_ADDRESS = { host: '127.0.0.1', port: 4174 } as const;

/** The address of the dev server as a URL, for the browser of the acceptance tests. */
export const DEV_SERVER_URL = `http://${DEV_SERVER_ADDRESS.host}:${DEV_SERVER_ADDRESS.port}`;

export default defineConfig({
    server: {
        host: DEV_SERVER_ADDRESS.host,
        port: DEV_SERVER_ADDRESS.port,
        strictPort: true,
    },
    oxc: {
        jsx: { runtime: 'automatic' },
    },
    test: {
        // The integration and unit tests live next to the code. tests/ holds the Playwright acceptance tests.
        include: ['src/**/*.test.{ts,tsx}'],
        environment: 'jsdom',
        setupFiles: ['./vitest.setup.ts'],
        coverage: {
            provider: 'v8',
            // Every file of src/, whether a test imports it or not, with no file left out (Q-2)
            include: ['src/**/*.{ts,tsx}'],
            exclude: ['src/**/*.test.{ts,tsx}'],
            reporter: ['text', 'html'],
            // The run fails below 100 % (Q-2)
            thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
        },
    },
});
