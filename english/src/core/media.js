/* Photos and goodbye messages are too big for the main store, so they live in IndexedDB on the phone. */
let dbp;
const db = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open('awda-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('m', mode); const q = fn(t.objectStore('m')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const put = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
export const get = (id) => tx('readonly', (s) => s.get(id));
export const del = (id) => tx('readwrite', (s) => s.delete(id));
export const clear = () => tx('readwrite', (s) => s.clear());
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Shrinks a photo so ten of them still fit in one PDF. */
export async function shrink(file, max = 1500) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That file isn’t a photo this phone can open.')); i.src = url; });
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.8));
  } finally { URL.revokeObjectURL(url); }
}
export const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
