/* Reading the finished will, getting the PDF, and sending it on WhatsApp to any number. */
import { S, save } from '../core/store.js';
import { SEC } from '../core/will-text.js';
import { head, ic, on, esc, toast, $, $$, confirm } from '../core/ui.js';
import { today, addDays, fmtG, fmtH } from '../core/dates.js';
import { personSheet } from './will.js';
import { seal, upload, revoke } from '../core/share.js';

const make = async () => { const m = await import('../core/pdf.js'); return { ...(await m.willPDF()), name: m.pdfName() }; };
const save2 = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
async function busy(b, label, fn) { const h = b.innerHTML; b.disabled = true; b.textContent = label; try { return await fn(); } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = h; } } }
const noName = () => { if (S.will.a.name?.trim()) return false; toast('Add your name first, in section 1'); location.hash = '#/will/faith'; return true; };

export function read(root) {
  const a = S.will.a, val = (f) => { if (f.t === 'row') return f.sub.filter((s) => +a[s.k] > 0).map((s) => `${s.l}: ${a[s.k]}`).join(', '); if (f.t === 'list') return (a[f.k] || []).map((x) => [x.a, x.b].filter((z) => z?.trim()).join(': ')).filter(Boolean).join('\n'); if (f.t === 'person') return [a[f.k]?.n, a[f.k]?.p].filter(Boolean).join(', '); if (f.t === 'photos') return S.will.photos.length ? `${S.will.photos.length} attached` : ''; return (a[f.k] || '').trim(); };
  const miss = [[!a.name?.trim(), 'your name', 'faith'], [!a.ex1?.n, 'an executor', 'exec'], [!a.w1?.n || !a.w2?.n, 'two witnesses', 'exec']].filter((x) => x[0]);
  root.innerHTML = `${head({ title: a.name?.trim() ? `The will of ${esc(a.name)}` : 'My will', sub: S.will.updated ? `${fmtH(S.will.updated, S.off)}, ${fmtG(S.will.updated)}` : '', back: '#/will' })}<main class="wrap">
    ${miss.length ? `<p class="note">Still missing: ${miss.map(([, t, s]) => `<a href="#/will/${s}">${t}</a>`).join(', ')}. You can get the PDF anyway.</p>` : ''}
    ${SEC.map((s, k) => { const r = s.f.map((f) => [f, val(f)]).filter((x) => x[1]); return r.length ? `<section class="card stack"><div class="between"><h2>${s.t}</h2><a class="ib flat" href="#/will/${s.id}" aria-label="Edit section ${k + 1}">${ic('edit')}</a></div>${r.map(([f, v]) => `<div><span class="soft small">${f.l}</span><p style="white-space:pre-wrap;overflow-wrap:anywhere" dir="auto">${esc(v)}</p></div>`).join('')}</section>` : ''; }).join('') || '<section class="card"><p>Nothing written yet. Start with your name and your declaration of faith.</p></section>'}</main>
    <div class="foot"><button class="btn" data-do="pdf">${ic('download')} Get the PDF</button><a class="btn quiet" href="#/will/send">${ic('send')} Send</a></div>`;
  on(root, { pdf(b) { if (noName()) return; busy(b, 'Making your PDF', async () => { try { const p = await make(); save2(p.blob, p.name); toast(p.missing ? `PDF saved. ${p.missing} photo isn’t on this phone and was left out.` : `PDF saved, ${p.pages} pages. Print it and sign it with your witnesses.`); } catch (e) { console.error(e); toast('The PDF couldn’t be made. Close other apps and try again.'); } }); } });
}

/* ── send ───────────────────────────────────────────────────────────────── */
const HINT = 'Start with the country code, like +961 or +49.';
let to = { name: '', phone: '+961 ' }, msg = null, ready = null;
export const digits = (s) => { let d = String(s).replace(/[^\d+]/g, ''); if (d.startsWith('+')) d = d.slice(1); else if (d.startsWith('00')) d = d.slice(2); else return ''; d = d.replace(/\D/g, '').replace(/^9610/, '961'); return d.length >= 9 && d.length <= 15 ? d : ''; };
const draft = (link, exp) => { const n = S.will.a.name?.trim() || 'the person sending this', f = to.name.trim().split(' ')[0]; return `Assalamu alaikum${f ? ` ${f}` : ''},\n\nThis is the will (wasiyyah) of ${n}, dated ${fmtH(S.will.updated || today(), S.off)} (${fmtG(S.will.updated || today())}).\n\nPlease open it, save a copy somewhere safe, and keep it private.${link ? `\n\n${link}\n\nThe link works until ${fmtG(exp)}.` : ''}`; };

export function send(root) {
  if (noName()) return; ready = null; msg = null;
  const draw = () => {
        root.innerHTML = `${head({ title: 'Send my will', sub: 'To any WhatsApp number, with a message telling them whose will it is.', back: '#/will' })}<main class="wrap">
      <section class="card stack"><h2>Who is it for?</h2>${S.will.people.length ? `<div>${S.will.people.map((p) => `<button class="person" data-do="pick" data-id="${p.id}"><span class="av">${esc(p.name[0])}</span><span class="grow"><b style="font-weight:600">${esc(p.name)}</b><span class="soft small" style="display:block">${esc([p.rel, p.phone].filter(Boolean).join(', '))}</span></span>${to.phone === p.phone && p.phone ? ic('check') : ''}</button>`).join('')}</div>` : ''}
        <div class="field"><label for="tn">Their name <span class="hint">(optional)</span></label><input class="in" id="tn" value="${esc(to.name)}" dir="auto" maxlength="80" autocomplete="off"></div>
        <div class="field"><label for="tp">Their WhatsApp number</label><input class="in" id="tp" value="${esc(to.phone)}" inputmode="tel" maxlength="24" autocomplete="off"><small id="tpe">${HINT}</small></div>
        <button class="link" data-do="addp">${ic('plus', 's')} Save someone to my list</button></section>
      <section class="card stack"><h2>The message</h2><textarea class="in" id="ms" rows="9" dir="auto" aria-label="Message">${esc(msg ?? draft())}</textarea><p class="soft small">A private link to the PDF is added when you tap the button.</p></section>
      <div id="act">${actions()}</div>
      <section class="card stack"><div><h3>Send the PDF file itself</h3><p class="soft" style="margin-top:4px">Your phone asks where to send it. Choose WhatsApp, then the person.</p></div><button class="btn ghost" data-do="file">${ic('share', 's')} Share the PDF</button></section>
      <p class="note">Your will is locked on this phone before it goes online, and only the link can open it. Anyone who has the link can read it, so send it only to people you trust. It’s deleted after 90 days.</p>
      <div id="links">${links()}</div></main>`;
  };
  const links = () => { const live = S.shares.filter((s) => s.exp >= today()); return `${live.length ? `<section class="card"><h3>Links you’ve sent</h3>${live.map((s) => `<div class="between" style="min-height:64px;border-top:1px solid var(--line)"><span><b style="font-weight:600">${esc(s.to || s.phone)}</b><span class="soft small" style="display:block">Sent ${fmtG(s.at, 1)}, works until ${fmtG(s.exp, 1)}</span></span><button class="btn sm ghost inl" data-do="off" data-id="${s.id}">Turn off</button></div>`).join('')}</section>` : ''}`; };
  const actions = () => (ready ? `<section class="card stack"><h2>${ic('check')} Ready</h2><p class="soft">WhatsApp opens with your message written. Tap send there.</p><a class="btn" id="wa" target="_blank" rel="noopener" href="${esc(ready.url)}">${ic('send')} Open WhatsApp</a><button class="btn ghost sm" data-do="again">Change something</button></section>` : `<button class="btn" data-do="prep">${ic('send')} Prepare for WhatsApp</button>`);
  draw();
  root.oninput = (e) => {
    if (e.target.id === 'tn') to.name = e.target.value; if (e.target.id === 'tp') { to.phone = e.target.value; $('#tpe').textContent = HINT; } if (e.target.id === 'ms') msg = e.target.value;
    if (ready) { ready = null; $('#act').innerHTML = actions(); }
    if (e.target.id === 'tn' && msg === null) $('#ms').value = draft();
  };
  on(root, {
    pick(b) { const p = S.will.people.find((x) => x.id === b.dataset.id); to = { name: p.name, phone: p.phone || '+961 ' }; ready = null; msg = null; draw(); if (!p.phone) toast('Add a number for this person'); },
    addp() { personSheet((p) => { if (p) to = { name: p.name, phone: p.phone || to.phone }; draw(); }, { name: to.name, phone: to.phone.trim().length > 5 ? to.phone : '' }); },
    again() { ready = null; $('#act').innerHTML = actions(); },
    async prep(b) {
      const d = digits(to.phone); if (!d) { $('#tpe').innerHTML = '<b>Enter the full number with its country code, like +961 70 123 456.</b>'; $('#tp').focus(); return; }
      await busy(b, 'Locking and preparing', async () => {
        let up, sealed;
        try { const p = await make(); sealed = await seal(p.blob, { name: S.will.a.name.trim(), file: p.name, date: `${fmtH(S.will.updated, S.off)}, ${fmtG(S.will.updated)}` }); } catch (e) { console.error(e); toast('The PDF couldn’t be made. Close other apps and try again.'); return; }
        try { up = await upload(sealed.bytes); } catch (e) { toast(e.status === 413 ? 'The photos make this file too large. Remove a few and try again.' : e.status === 429 ? 'Too many links in a short time. Wait a minute and try again.' : 'No connection right now. You can still share the PDF file below.'); return; }
        const link = `${location.origin}/w#${up.id}.${sealed.key}`; const exp = up.exp;
        const body = msg === null ? draft(link, exp) : `${msg.trim()}\n\n${link}\n\nThe link works until ${fmtG(exp)}.`;
        S.shares.push({ id: up.id, del: up.del, to: to.name.trim(), phone: `+${d}`, at: today(), exp }); save();
        ready = { url: `https://wa.me/${d}?text=${encodeURIComponent(body)}` };
      });
      if (ready) { $('#links').innerHTML = links(); $('#act').innerHTML = actions(); $('#wa').focus({ preventScroll: true }); $('#act').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    },
    file(b) { busy(b, 'Making your PDF', async () => { let p; try { p = await make(); } catch { toast('The PDF couldn’t be made. Close other apps and try again.'); return; } const f = new File([p.blob], p.name, { type: 'application/pdf' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: ($('#ms').value || draft()).trim() }); } catch (e) { if (e.name !== 'AbortError') { save2(p.blob, p.name); toast('Saved to your phone. Attach it in WhatsApp.'); } } } else { save2(p.blob, p.name); toast('Saved. Attach it in WhatsApp with the paperclip.'); } }); },
    off(b) { const s = S.shares.find((x) => x.id === b.dataset.id); confirm('Turn off this link?', `${esc(s.to || s.phone)} won’t be able to open the will from it any more. A copy they’ve already saved stays with them.`, 'Turn it off', async () => { try { await revoke(s.id, s.del); S.shares = S.shares.filter((x) => x.id !== s.id); save(); draw(); toast('The link is off'); } catch { toast('No connection. Try again when you’re online.'); } }); },
  });
}
