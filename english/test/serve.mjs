/* Runs the real Worker code locally: static files from dist/public, a Map standing in for KV. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import w from '../worker/index.js';
const kv = new Map(), T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.ttf': 'font/ttf' };
const csp = fs.readFileSync('dist/public/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)[1];
const env = { WILLS: { async put(k, v, o) { kv.set(k, { v, m: o.metadata }); }, async get(k) { return kv.get(k)?.v ?? null; }, async getWithMetadata(k) { const x = kv.get(k); return { value: x ? { cancel() {} } : null, metadata: x?.m }; }, async delete(k) { kv.delete(k); } },
  ASSETS: { async fetch(r) { let p = new URL(r.url).pathname; if (p === '/') p = '/index.html'; if (p === '/w') p = '/w.html'; const f = path.join('dist/public', p); if (!fs.existsSync(f)) return new Response('nf', { status: 404 }); return new Response(fs.readFileSync(f), { headers: { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-security-policy': csp } }); } } };
export const store = kv;
export const start = (port) => new Promise((ok) => { const s = http.createServer(async (q, a) => { const ch = []; for await (const c of q) ch.push(c); const r = await w.fetch(new Request(`http://localhost:${port}${q.url}`, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(ch), duplex: 'half' }), env); a.writeHead(r.status, Object.fromEntries(r.headers)); a.end(Buffer.from(await r.arrayBuffer())); }).listen(port, () => ok(s)); });
if (process.argv[2]) { await start(+process.argv[2]); console.log('on', process.argv[2]); }
