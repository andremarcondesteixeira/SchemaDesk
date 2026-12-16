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
    },
});
