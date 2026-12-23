import { defineConfig } from 'vitest/config';

export const PORT = 4173;

export default defineConfig({
    server: {
        // 127.0.0.1 rather than localhost, which may resolve to IPv6 on Windows
        host: '127.0.0.1',
        port: PORT,
        strictPort: true,
    },
    preview: {
        host: '127.0.0.1',
        port: PORT,
        strictPort: true,
    },
    build: {
        // The page is prototype.html, not Vite's default index.html
        rolldownOptions: {
            input: 'prototype.html',
        },
    },
    test: {
        // Unit tests live next to the code; tests/ holds the Playwright end-to-end suite
        include: ['src/**/*.test.ts'],
        coverage: {
            // Coverage says which lines of the application the unit tests run. It is measured on every unit
            // test run (see the scripts of package.json), and the run FAILS when a line, a branch or
            // a function of src/ is run by no test: the four thresholds below are 100 %.
            provider: 'v8',
            // Every file of src/, whether a test imports it or not: a file that no test reaches counts as not covered
            include: ['src/**/*.ts'],
            exclude: [
                'src/**/*.test.ts',
                // The one file with nothing to test: it finds the element of prototype.html and starts the
                // application in it. The end-to-end suite (tests/) runs it, in a real browser.
                'src/main.ts',
            ],
            // 'text' prints the table in the terminal; 'html' writes the pages of coverage/, which show
            // each file with the lines that were not run
            reporter: ['text', 'html'],
            thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
        },
    },
});
