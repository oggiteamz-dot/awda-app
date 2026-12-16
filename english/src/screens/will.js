import { S, save } from '../core/store.js';
import { P, left } from '../core/plans.js';
import { today, fmtG, fmtH } from '../core/dates.js';
import { fastOwed, fastDone } from '../core/store.js';
import { head, gear, ic, on, esc, pl, toast, sheet, closeSheet, confirm, $, $$ } from '../core/ui.js';
import { SEC, V180 } from '../core/will-text.js';
import * as M from '../core/media.js';

const A = () => S.will.a;
export const touch = () => { const t = today(); S.will.created ||= t; S.will.updated = t; save(); };
const has = (v) => (Array.isArray(v) ? v.some((r) => (r.a || r.b || '').trim()) : v && typeof v === 'object' ? !!(v.n || v.p) : !!String(v ?? '').trim());
export const filled = (s) => s.f.reduce((n, f) => n + (f.t === 'row' ? f.sub.some((x) => has(A()[x.k])) : f.t === 'photos' ? S.will.photos.length > 0 : has(A()[f.k])) * 1, 0);
export const progress = () => { const done = SEC.filter((s) => filled(s)).length; return { done, started: !!S.will.created }; };

export function will(root) {
  const p = progress(), w = S.will;
  root.innerHTML = `${head({ title: 'My will', sub: p.started ? `Last changed ${fmtG(w.updated)}<br>${fmtH(w.updated, S.off)}` : 'The Islamic will, al-wasiyyah', right: gear })}<main class="wrap enter">
    ${p.started ? '' : `<section class="card"><p class="verse">${V180.ar}</p><p style="text-align:center;margin-top:6px">${V180.en}</p><p class="soft small" style="text-align:center;margin-top:6px">${V180.ref}</p></section>`}
    <section class="card" style="padding-block:8px">${SEC.map((s, k) => { const n = filled(s); return `<a class="art" href="#/will/${s.id}"><span class="no">${k + 1}</span><span><b>${s.t}</b><span class="small">${n ? `${n} of ${s.f.length} answered` : s.s}</span></span>${ic(n === s.f.length ? 'check' : 'next', 's')}</a>`; }).join('')}</section>
    ${p.started ? `<a class="btn" href="#/will/read">${ic('doc')} Read it and get the PDF</a><a class="btn ghost" href="#/will/send">${ic('send')} Send it on WhatsApp</a>` : `<a class="btn" href="#/will/faith">Start writing</a>`}
    <section class="card" style="padding-block:6px"><a class="art" href="#/will/messages"><span>${ic('video')}</span><span><b>Goodbye messages</b><span class="small">${w.msgs.length ? pl(w.msgs.length, 'message') : 'Record a video or your voice for someone'}</span></span>${ic('next', 's')}</a></section>
    <p class="note">Skip whatever doesn’t apply to you. Blank answers don’t appear in the PDF. Everything saves as you type, on this phone.</p>
    <p class="soft small" style="padding:0 4px">This is a religious will. If you want it to count in court where you live, ask a lawyer or notary what else it needs.</p>
    ${p.started ? `<button class="link" data-do="wipe" style="justify-self:center">${ic('trash', 's')} Delete my will</button>` : ''}</main>`;
  on(root, { wipe() { confirm('Delete your will?', 'This deletes every answer, photo and goodbye message on this phone. Links you’ve already sent keep working until they expire, unless you turn them off first.', 'Delete everything', async () => { try { for (const x of [...S.will.photos, ...S.will.msgs]) await M.del(x.id); } catch { /* already gone */ } S.will = { a: {}, people: S.will.people, photos: [], msgs: [], created: '', updated: '' }; save(); will(root); toast('Your will is deleted'); }, true); } });
}

const phoneVal = (v) => esc(v || '');
function field(f) {
  const v = A()[f.k], L = `<label for="f_${f.k}">${f.l}${f.h ? ` <small style="display:block">${f.h}</small>` : ''}</label>`;
  if (f.t === 'text') return `<div class="field">${L}<input class="in" id="f_${f.k}" data-k="${f.k}" value="${esc(v)}" placeholder="${f.ph || ''}" maxlength="300" dir="auto" ${f.k === 'name' ? 'autocomplete="name"' : 'autocomplete="off"'}></div>`;
  if (f.t === 'phone') return `<div class="field">${L}<input class="in" id="f_${f.k}" data-k="${f.k}" value="${phoneVal(v)}" inputmode="tel" autocomplete="tel" placeholder="+961 70 123 456" maxlength="24"></div>`;
  if (f.t === 'area') return `<div class="field">${L}<textarea class="in" id="f_${f.k}" data-k="${f.k}" rows="${f.rows}" dir="auto" maxlength="8000">${esc(v)}</textarea>${f.def && v !== f.def ? `<button class="link" style="min-height:44px" data-do="def" data-k="${f.k}">${has(v) ? 'Go back to the suggested wording' : 'Use the suggested wording'}</button>` : ''}</div>`;
  if (f.t === 'row') return `<div class="field"><span class="lab">${f.l}</span><div class="${f.sub.length > 2 ? 'trio' : 'duo'}">${f.sub.map((x) => `<label><input class="in num" data-k="${x.k}" data-num inputmode="numeric" value="${esc(A()[x.k])}" placeholder="0" maxlength="5" autocomplete="off">${x.l}</label>`).join('')}</div>${f.fill && canFill(f.fill) ? `<button class="link" data-do="fill" data-w="${f.fill}">${ic('sync', 's')} Use my number: ${fillText(f.fill)}</button>` : ''}</div>`;
  if (f.t === 'person') { const o = v || {}; return `<div class="item"><span class="lab">${f.l}${f.h ? `<small style="display:block;font-weight:400" class="hint">${f.h}</small>` : ''}</span><input class="in" data-p="${f.k}" data-q="n" value="${esc(o.n)}" placeholder="Name" aria-label="${f.l}, name" dir="auto" maxlength="120" autocomplete="off"><input class="in" data-p="${f.k}" data-q="p" value="${phoneVal(o.p)}" placeholder="Phone, with country code" inputmode="tel" aria-label="${f.l}, phone" maxlength="24" autocomplete="off"></div>`; }
  if (f.t === 'list') { const r = v?.length ? v : [{ a: '', b: '' }]; return `<div class="field"><span class="lab">${f.l}</span>${r.map((x, k) => `<div class="item"><input class="in" data-l="${f.k}" data-n="${k}" data-q="a" value="${esc(x.a)}" placeholder="${f.a}" aria-label="${f.l}: ${f.a}" dir="auto" maxlength="300"><input class="in" data-l="${f.k}" data-n="${k}" data-q="b" value="${esc(x.b)}" placeholder="${f.b}" aria-label="${f.l}: ${f.b}" dir="auto" maxlength="300">${r.length > 1 ? `<button class="link" data-do="rm" data-k="${f.k}" data-n="${k}">${ic('trash', 's')} Remove</button>` : ''}</div>`).join('')}<button class="btn sm ghost" data-do="more" data-k="${f.k}">${ic('plus', 's')} Add another</button></div>`; }
  if (f.t === 'photos') return `<div class="field"><span class="lab">${f.l}<small style="display:block">${f.h}</small></span><div class="thumbs" id="thumbs"></div>${S.will.photos.length < 10 ? `<label class="btn sm ghost" style="cursor:pointer">${ic('image', 's')} Add photos<input type="file" accept="image/*" multiple id="ph" style="position:absolute;opacity:0;width:1px;height:1px"></label>` : ''}</div>`;
  return '';
}
const prayDays = () => { if (!S.qada) return 0; const l = left(S.qada); return Math.max(...P.map((k) => l[k])); };
const canFill = (w) => (w === 'pray' ? prayDays() > 0 : fastOwed() - fastDone() > 0);
const ymd = (n) => ({ y: Math.floor(n / 365), m: Math.floor((n % 365) / 30), d: (n % 365) % 30 });
const fillText = (w) => { if (w === 'fast') return pl(fastOwed() - fastDone(), 'day'); const x = ymd(prayDays()); return [x.y && pl(x.y, 'year'), x.m && pl(x.m, 'month'), x.d && pl(x.d, 'day')].filter(Boolean).join(', '); };

export function section(root, id) {
  const k = SEC.findIndex((s) => s.id === id), s = SEC[k]; if (!s) { location.hash = '#/will'; return; }
  let seeded = false; s.f.forEach((f) => { if (f.def && A()[f.k] === undefined) { A()[f.k] = f.def; seeded = true; } });
  if (id === 'faith' && A().name === undefined && S.name) A().name = S.name;
  if (seeded) touch();
  const draw = () => {
    const y = scrollY;
    root.innerHTML = `${head({ title: s.t, sub: s.i, back: '#/will', extra: `<div class="pbar" role="img" aria-label="Section ${k + 1} of 8">${SEC.map((_, n) => `<i class="${n <= k ? 'on' : ''}"></i>`).join('')}</div>` })}<main class="wrap"><section class="card stack" style="gap:24px">${s.f.map(field).join('')}</section></main>
      <div class="foot">${k ? `<a class="btn quiet back" href="#/will/${SEC[k - 1].id}" aria-label="Section before">${ic('prev')}</a>` : ''}<a class="btn" href="${k < 7 ? `#/will/${SEC[k + 1].id}` : '#/will/read'}">${k < 7 ? `Next: ${SEC[k + 1].t}` : 'Read my will'}</a></div>`;
    scrollTo(0, y); grow(); if ($('#thumbs')) thumbs();
  };
  const grow = () => $$('textarea', root).forEach((t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 4}px`; });
  const thumbs = async () => {
    const box = $('#thumbs'); const out = [];
    for (const p of S.will.photos) { const b = await M.get(p.id).catch(() => null); out.push(`<div>${b ? `<img alt="Document photo" src="${URL.createObjectURL(b)}">` : '<p class="small soft" style="padding:8px">Not on this phone</p>'}<button data-do="rmph" data-id="${p.id}" aria-label="Remove photo">${ic('close', 's')}</button></div>`); }
    if (box.isConnected) box.innerHTML = out.join('');
  };
  draw();
  root.oninput = (e) => {
    const t = e.target, d = t.dataset;
    if (d.k) { if ('num' in d) t.value = t.value.replace(/\D/g, ''); A()[d.k] = t.value; if (d.k === 'name') S.name = t.value.trim(); }
    else if (d.p) A()[d.p] = { ...(A()[d.p] || {}), [d.q]: t.value };
    else if (d.l) { const r = (A()[d.l] ||= [{ a: '', b: '' }]); (r[+d.n] ||= { a: '', b: '' })[d.q] = t.value; } else return;
    if (t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 4}px`; }
    touch();
  };
  root.onchange = async (e) => {
    if (e.target.id !== 'ph') return; const files = [...e.target.files].slice(0, 10 - S.will.photos.length); let bad = 0;
    for (const f of files) { try { const b = await M.shrink(f), pid = M.uid(); await M.put(pid, b); S.will.photos.push({ id: pid }); touch(); } catch { bad++; } }
    draw(); toast(bad ? `${pl(bad, 'photo')} couldn’t be added. Try a JPG or PNG.` : 'Added');
  };
  on(root, {
    def(b) { const f = s.f.find((x) => x.k === b.dataset.k); A()[f.k] = f.def; touch(); draw(); },
    more(b) { const r = (A()[b.dataset.k] ||= [{ a: '', b: '' }]); r.push({ a: '', b: '' }); save(); draw(); $$(`[data-l="${b.dataset.k}"][data-q="a"]`, root).at(-1)?.focus(); },
    rm(b) { A()[b.dataset.k].splice(+b.dataset.n, 1); touch(); draw(); },
    fill(b) { if (b.dataset.w === 'fast') { const n = fastOwed() - fastDone(); A().fastM = String(Math.floor(n / 30) || ''); A().fastD = String(n % 30 || ''); } else { const x = ymd(prayDays()); A().prayY = String(x.y || ''); A().prayM = String(x.m || ''); A().prayD = String(x.d || ''); } touch(); draw(); toast('Filled in from your tracker'); },
    async rmph(b) { await M.del(b.dataset.id).catch(() => {}); S.will.photos = S.will.photos.filter((p) => p.id !== b.dataset.id); touch(); draw(); },
  });
}

/* People: who the messages are for, and who the will can be sent to. */
export function personSheet(done, p = {}) {
  sheet(`<div class="stack"><div class="field"><label for="pn">Name</label><input class="in" id="pn" value="${esc(p.name)}" dir="auto" maxlength="80" autocomplete="off"></div><div class="field"><label for="pp">WhatsApp number</label><input class="in" id="pp" value="${esc(p.phone)}" inputmode="tel" placeholder="+961 70 123 456" maxlength="24" autocomplete="off"><small>Start with the country code</small></div><div class="field"><label for="pr">Who they are to you <span class="hint">(optional)</span></label><input class="in" id="pr" value="${esc(p.rel)}" placeholder="Brother, wife, friend" maxlength="40" autocomplete="off"></div></div>
    <div class="stack gap"><button class="btn" data-do="ok">Save</button>${p.id ? '<button class="btn ghost" data-do="del">Remove this person</button>' : ''}</div>`, {
    ok() { const name = $('#pn').value.trim(), phone = $('#pp').value.trim(); if (!name) { $('#pn').focus(); toast('Enter a name'); return; } const o = { id: p.id || M.uid(), name, phone, rel: $('#pr').value.trim() }; const i = S.will.people.findIndex((x) => x.id === o.id); if (i < 0) S.will.people.push(o); else S.will.people[i] = o; save(); closeSheet(); done(o); },
    del() { S.will.people = S.will.people.filter((x) => x.id !== p.id); save(); closeSheet(); done(null); },
  }, { title: p.id ? 'Edit person' : 'Add a person' });
}

export function messages(root) {
  const ppl = [{ id: 'all', name: 'Everyone', rel: 'A message for all of them' }, ...S.will.people];
  root.innerHTML = `${head({ title: 'Goodbye messages', sub: 'What you’d like them to hear from you, in your own voice.', back: '#/will' })}<main class="wrap">
    <p class="note">Recordings stay on this phone only. If the phone is lost, they’re lost too, so send yourself or someone you trust a copy.</p>
    ${ppl.map((p) => { const ms = S.will.msgs.filter((m) => m.to === p.id); return `<section class="card stack"><div class="row"><span class="person" style="border:0;padding:0;min-height:0"><span class="av">${esc(p.name[0] || '')}</span><span><h3>${esc(p.name)}</h3><span class="soft small">${esc(p.rel || '')}</span></span></span></div>
      ${ms.map((m) => `<div class="item" data-m="${m.id}"><div class="slot soft small">Loading</div><div class="row"><button class="btn sm quiet" data-do="share" data-id="${m.id}">${ic('share', 's')} Send a copy</button><button class="ib flat" data-do="del" data-id="${m.id}" aria-label="Delete message">${ic('trash', 's')}</button></div></div>`).join('')}
      <div class="row"><label class="btn sm ghost" style="cursor:pointer">${ic('video', 's')} Video<input type="file" accept="video/*" capture="user" data-to="${p.id}" data-kind="video" style="position:absolute;opacity:0;width:1px;height:1px"></label><button class="btn sm ghost" data-do="rec" data-to="${p.id}">${ic('mic', 's')} Voice</button></div></section>`; }).join('')}
    <button class="btn quiet" data-do="add">${ic('plus', 's')} Add a person</button></main>`;
  $$('[data-m]', root).forEach(async (el) => { const m = S.will.msgs.find((x) => x.id === el.dataset.m), b = await M.get(m.id).catch(() => null); const s = $('.slot', el); if (!s) return; s.outerHTML = b ? `<${m.kind} controls playsinline preload="metadata" src="${URL.createObjectURL(b)}"></${m.kind}>` : '<p class="small soft">This recording isn’t on this phone.</p>'; });
  const keep = async (blob, kind, to) => { const id = M.uid(); try { await M.put(id, blob); S.will.msgs.push({ id, to, kind, at: today(), type: blob.type }); touch(); messages(root); toast('Saved on this phone'); } catch { toast('Not enough space on this phone. Try a shorter message.'); } };
  root.onchange = (e) => { const f = e.target.files?.[0]; if (f) keep(f, e.target.dataset.kind, e.target.dataset.to); };
  on(root, {
    add() { personSheet(() => messages(root)); },
    async share(b) { const m = S.will.msgs.find((x) => x.id === b.dataset.id), bl = await M.get(m.id); if (!bl) return; const ext = (bl.type.split('/')[1] || 'mp4').split(';')[0].replace('quicktime', 'mov').replace('mpeg', 'mp3'); const f = new File([bl], `message.${ext}`, { type: bl.type.split(';')[0] }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); } },
    del(b) { confirm('Delete this message?', 'It’s only on this phone, so it can’t be brought back.', 'Delete it', async () => { await M.del(b.dataset.id).catch(() => {}); S.will.msgs = S.will.msgs.filter((x) => x.id !== b.dataset.id); touch(); messages(root); }, true); },
    async rec(b) {
      let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast('Allow the microphone for this app, then try again.'); return; }
      const r = new MediaRecorder(st), parts = []; let sec = 0, saveIt = false;
      r.ondataavailable = (e) => parts.push(e.data); r.onstop = () => { st.getTracks().forEach((t) => t.stop()); clearInterval(iv); if (saveIt) keep(new Blob(parts, { type: r.mimeType || 'audio/webm' }), 'audio', b.dataset.to); };
      const w = sheet(`<div style="text-align:center"><p class="big num" id="rt" style="margin:18px 0">0:00</p><p class="soft">Recording. Take your time.</p></div><div class="stack gap"><button class="btn" data-do="stop">Finish and save</button></div>`, { stop() { saveIt = true; r.stop(); closeSheet(); } }, { title: 'Voice message' });
      const iv = setInterval(() => { sec++; if ($('#rt', w)) $('#rt', w).textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; if (!w.isConnected && r.state !== 'inactive') r.stop(); }, 1000); r.start(1000);
    },
  });
}
