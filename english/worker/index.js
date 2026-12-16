/* Serves the app, and keeps locked will files for 90 days. It only ever sees encrypted bytes:
 * the key is after the # in the link, which a browser does not send. */
const MAX = 12 * 1024 * 1024, DAYS = 90;
const id = (n) => { const b = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, '0')).join('');
const H = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...H, 'content-type': 'application/json' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/api\/w(?:\/([\w-]{20,30}))?$/);
    if (!m) return u.pathname.startsWith('/api/') ? json({ error: 'not found' }, 404) : env.ASSETS.fetch(req);
    if (req.method === 'POST' && !m[1]) {
      if (req.headers.get('origin') !== u.origin) return json({ error: 'origin' }, 403);
      if (env.RATE) { const { success } = await env.RATE.limit({ key: req.headers.get('cf-connecting-ip') || 'x' }); if (!success) return json({ error: 'slow down' }, 429); }
      if (+req.headers.get('content-length') > MAX) return json({ error: 'too large' }, 413);
      const body = await req.arrayBuffer(); if (body.byteLength > MAX) return json({ error: 'too large' }, 413); if (body.byteLength < 64) return json({ error: 'empty' }, 400);
      const k = id(16), del = id(16), exp = new Date(Date.now() + DAYS * 864e5);
      await env.WILLS.put(k, body, { expirationTtl: (DAYS + 1) * 86400, metadata: { d: await sha(del) } });
      return json({ id: k, del, exp: exp.toISOString().slice(0, 10) }, 201);
    }
    if (m[1] && req.method === 'GET') { const b = await env.WILLS.get(m[1], 'arrayBuffer'); return b ? new Response(b, { headers: { ...H, 'content-type': 'application/octet-stream' } }) : json({ error: 'gone' }, 404); }
    if (m[1] && req.method === 'DELETE') {
      const { value, metadata } = await env.WILLS.getWithMetadata(m[1], 'stream'); if (!value) return json({ error: 'gone' }, 404); await value.cancel?.();
      if ((await sha(req.headers.get('x-del') || '')) !== metadata?.d) return json({ error: 'no' }, 403);
      await env.WILLS.delete(m[1]); return json({ ok: true });
    }
    return json({ error: 'method' }, 405);
  },
};
