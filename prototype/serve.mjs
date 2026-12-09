// Serves the prototype over HTTP. Browsers don't load ES modules from file:// pages,
// so prototype.html must be opened through this server: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT ?? 4173);
const CONTENT_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
};

createServer(async (request, response) => {
    const { pathname } = new URL(request.url, `http://${HOST}`);
    if (pathname === '/') {
        response.writeHead(302, { Location: '/prototype.html' }).end();
        return;
    }

    const filePath = normalize(join(ROOT, decodeURIComponent(pathname)));
    const contentType = CONTENT_TYPES[extname(filePath)];
    // Only known file types, and nothing outside the prototype folder
    if (!filePath.startsWith(ROOT) || !contentType) {
        response.writeHead(404).end('Not found');
        return;
    }

    try {
        const body = await readFile(filePath);
        // no-store: edits show up on the next reload
        response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' }).end(body);
    } catch {
        response.writeHead(404).end('Not found');
    }
}).listen(PORT, HOST, () => {
    console.log(`SchemaDesk prototype: http://${HOST}:${PORT}/`);
});
