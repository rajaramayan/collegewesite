// `node serve.mjs [port]` serves dist/ and the assistant at /api/ask. It listens on this computer only;
// on a server, put the web host's HTTPS proxy in front of it.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

try { process.loadEnvFile(join(dirname(fileURLToPath(import.meta.url)), '.env')); } catch {}
const { handleAsk } = await import('./ask.mjs');
const { handleAdmin } = await import('./admin.mjs');

const dist = join(dirname(fileURLToPath(import.meta.url)), 'dist');
const port = Number(process.argv[2]) || Number(process.env.PORT) || 8190;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.xml': 'application/xml', '.txt': 'text/plain' };

createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/api/ask') return await handleAsk(req, res);
    if (p === '/admin' || p.startsWith('/admin/')) return await handleAdmin(req, res, p);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(dist, p));
    if (!file.startsWith(dist + sep)) throw new Error('outside dist');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'x-content-type-options': 'nosniff' }).end(body);
  } catch {
    if (res.headersSent) return res.end();
    res.writeHead(404, { 'content-type': types['.html'] }).end(await readFile(join(dist, '404.html')).catch(() => 'Not found'));
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
