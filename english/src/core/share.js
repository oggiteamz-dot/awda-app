/* The private will link. The PDF is locked on this phone before it leaves; the key sits after the # in the link,
 * which browsers never send to a server. Our storage only ever holds bytes nobody can open without the link. */
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function seal(pdfBlob, meta) {
  const key = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ck = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const head = new TextEncoder().encode(JSON.stringify(meta)), body = new Uint8Array(await pdfBlob.arrayBuffer());
  const plain = new Uint8Array(4 + head.length + body.length);
  new DataView(plain.buffer).setUint32(0, head.length); plain.set(head, 4); plain.set(body, 4 + head.length);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ck, plain));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  return { bytes: out, key: b64u(key) };
}
export async function open(bytes, key) {
  const ck = await crypto.subtle.importKey('raw', un(key), 'AES-GCM', false, ['decrypt']);
  const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, ck, bytes.slice(12)));
  const n = new DataView(p.buffer).getUint32(0);
  return { meta: JSON.parse(new TextDecoder().decode(p.slice(4, 4 + n))), pdf: new Blob([p.slice(4 + n)], { type: 'application/pdf' }) };
}
export async function upload(bytes) {
  const r = await fetch('/api/w', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: bytes });
  if (!r.ok) throw Object.assign(new Error('upload'), { status: r.status });
  return r.json(); // { id, del, exp }
}
export const revoke = (id, del) => fetch(`/api/w/${id}`, { method: 'DELETE', headers: { 'x-del': del } }).then((r) => { if (!r.ok && r.status !== 404) throw new Error('revoke'); });
