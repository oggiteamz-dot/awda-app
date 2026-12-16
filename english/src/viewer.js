/* What the person receiving the will sees. The key is read from after the # and never leaves this phone. */
import { open } from './core/share.js';
import { head, esc, ic, $ } from './core/ui.js';
const root = $('#app');
const show = (t, s, inner) => { root.innerHTML = `${head({ title: t, sub: s })}<main class="wrap">${inner}</main>`; const b = $('#re'); if (b) b.onclick = () => location.reload(); };
async function go() {
  const [id, key] = location.hash.slice(1).split('.');
  if (!id || !key) return show('This link isn’t complete', '', '<section class="card"><p>Part of the link is missing. Open it again from the original WhatsApp message, or ask the sender for a new one.</p></section>');
  show('Opening the will', 'One moment', '<section class="card"><p class="soft">Unlocking it on your phone.</p></section>');
  let r; try { r = await fetch(`/api/w/${encodeURIComponent(id)}`); } catch { return show('No connection', '', '<section class="card stack"><p>Check your internet, then try again.</p><button class="btn" id="re">Try again</button></section>'); }
  if (!r.ok) return show('This link no longer works', '', '<section class="card"><p>It may have expired, or the sender turned it off. Ask them for a new one.</p></section>');
  let o; try { o = await open(new Uint8Array(await r.arrayBuffer()), key); } catch { return show('This link isn’t complete', '', '<section class="card"><p>The last part of the link is missing or changed. Open it again from the original message.</p></section>'); }
  const url = URL.createObjectURL(o.pdf);
  document.title = `The will of ${o.meta.name}`;
  show(`The will of ${esc(o.meta.name)}`, esc(o.meta.date), `<section class="card stack"><p>${esc(o.meta.name)} has trusted you with a copy of their Islamic will. Save it somewhere safe, and keep it private.</p><a class="btn" id="dl" href="${url}" download="${esc(o.meta.file)}">${ic('download')} Save the PDF</a><a class="btn ghost" href="${url}" target="_blank" rel="noopener">${ic('doc')} Read it now</a></section><p class="note">This link stops working after a while, so save the PDF rather than relying on it.</p>`);
}
go(); addEventListener('hashchange', go);
