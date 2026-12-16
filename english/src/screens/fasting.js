/* Fasts to make up. The person sets the number by hand, in whatever way suits them. Nothing here is calculated for them. */
import { S, save, fastOwed, fastDone, setFast } from '../core/store.js';
import { today, fmtG, fmtH, monthName, iso, parse, fastNote } from '../core/dates.js';
import { head, gear, ic, on, num, pl, esc, toast, sheet, closeSheet, $, $$, stepper, steps, val, confirm } from '../core/ui.js';
import { rosette } from '../core/ornament.js';
import { uid } from '../core/media.js';
import { moment } from './prayer.js';

let month = null, unit = 'days';
const WD7 = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 0]];
export function fasting(root) {
  const d = today(); month ||= d.slice(0, 7);
  if (!S.fast) return first(root);
  const o = fastOwed(), n = fastDone(), l = o - n, did = !!S.flog[d], note = fastNote(d, S.off);
  root.innerHTML = `${head({ title: 'Fasting', sub: fmtH(d, S.off), right: gear })}<main class="wrap enter">
    <section class="card"><div class="between"><h2>${l ? 'Fasts to make up' : 'All made up'}</h2><button class="ib flat" data-do="edit" aria-label="Edit my fasts">${ic('edit')}</button></div>
      <div class="row" style="align-items:flex-end;margin:12px 0 16px"><div class="big num">${num(n)}</div><p class="soft">of ${pl(o, 'fast')} made up${l ? `, ${num(l)} to go` : '. Alhamdulillah.'}</p></div>
      ${o <= 150 ? `<div class="tiles" role="img" aria-label="${n} of ${o} made up">${Array.from({ length: o }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</div>` : `<div style="display:grid;place-items:center">${rosette(n / o, { size: 210 })}</div>`}
      ${l || did ? `<button class="btn ${did ? 'quiet' : ''}" style="margin-top:18px" data-do="today">${ic('check')} ${did ? 'Fasted today' : 'I’m making one up today'}</button>` : ''}
      ${note && !did ? `<p class="note" style="margin-top:12px">${note}</p>` : ''}</section>
    ${S.fast.sets.length > 1 || S.fast.sets[0]?.label ? `<section class="card"><h3>Your lists</h3>${S.fast.sets.map((s) => `<div class="between" style="min-height:44px"><span>${esc(s.label || 'Fasts')}</span><span class="soft num">${pl(s.days, 'day')}</span></div>`).join('')}</section>` : ''}
    <section class="card" id="calbox">${cal()}</section>
    <section class="card"><h3>Days you plan to fast</h3><p class="soft small" style="margin:4px 0 12px">Optional. The home page reminds you on those days.</p><div class="chips g7">${WD7.map(([t, v]) => `<button class="chip" data-do="wd" data-v="${v}" aria-pressed="${(S.fast.wd || []).includes(v)}">${t}</button>`).join('')}</div></section>
    <section class="card"><h3>Good to know</h3><ul class="ticks" style="margin-top:12px">
      <li>${ic('check', 's')}<span>Try to make them up before the next Ramadan. If you could have and didn’t, you still make up the fast and also give one mudd of food, about 750 grams, to someone poor for each day.</span></li>
      <li>${ic('check', 's')}<span>If an illness lasted from one Ramadan right through to the next, those fasts aren’t made up. One mudd of food is given for each day instead.</span></li>
      <li>${ic('check', 's')}<span>Once it’s past noon, don’t break a make-up fast on purpose. Doing so carries its own penalty.</span></li></ul><a class="link" style="margin-top:8px" href="#/about">Where this comes from ${ic('next', 's')}</a></section></main>`;
  on(root, { ...acts(root) });
}
function first(root) {
  const draw = () => {
    root.innerHTML = `${head({ title: 'Fasting', sub: 'For the fasts you missed, whatever the reason.', right: gear })}<main class="wrap"><section class="card"><h2>How many do you want to make up?</h2>
      <div class="seg" style="margin:16px 0 6px"><button data-do="unit" data-u="days" aria-pressed="${unit === 'days'}">Days</button><button data-do="unit" data-u="months" aria-pressed="${unit === 'months'}">Months</button></div>
      ${stepper('n', unit === 'days' ? 'Days' : 'Months', 0, unit === 'months' ? '30 days each' : '')}
      <div class="field" style="margin-top:12px"><label for="lb">Name it <span class="hint">(optional)</span></label><input class="in" id="lb" maxlength="40" placeholder="Ramadan 2019, travel, pregnancy"></div>
      <div class="stack gap"><button class="btn" data-do="ok" id="ok" disabled>Save</button></div></section><p class="soft small" style="padding:0 6px">Set it however you like. You can add more lists and change the number later.</p></main>`;
  };
  const c = () => { $('#ok').disabled = !val('n'); };
  draw(); root.oninput = c;
  on(root, { ...steps(c), unit(b) { const v = val('n'), t = $('#lb').value; unit = b.dataset.u; draw(); $('#n').value = v || ''; $('#lb').value = t; c(); }, ok() { S.fast = { sets: [{ id: uid(), label: $('#lb').value.trim(), days: Math.min(99999, val('n') * (unit === 'months' ? 30 : 1)) }], before: 0, wd: [] }; save(); scrollTo(0, 0); fasting(root); toast('Saved'); } });
}
function cal() {
  const [y, m] = month.split('-').map(Number), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, len = new Date(y, m, 0).getDate(), t = today();
  return `<div class="between"><h2>${monthName(m - 1)} ${y}</h2><span class="row" style="gap:6px"><button class="ib flat" data-do="mprev" aria-label="Month before">${ic('prev')}</button><button class="ib flat" data-do="mnext" aria-label="Month after" ${month >= t.slice(0, 7) ? 'disabled style="opacity:.35"' : ''}>${ic('next')}</button></span></div>
  <div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}${'<em></em>'.repeat(lead)}${Array.from({ length: len }, (_, k) => { const s = iso(new Date(y, m - 1, k + 1)); return `<button data-do="day" data-d="${s}" class="${S.flog[s] ? 'full' : ''} ${s === t ? 'now' : ''}" ${s > t ? 'disabled' : ''} aria-pressed="${!!S.flog[s]}" aria-label="${fmtG(s)}">${k + 1}</button>`; }).join('')}</div><p class="small soft" style="margin-top:12px">Tap a day to mark a fast you made up.</p>`;
}
const still = (r) => $$('.enter', r).forEach((e) => e.classList.remove('enter'));
const acts = (root) => {
  const tog = (d) => {
    const on1 = !S.flog[d], was = fastDone(), y = scrollY;
    if (on1 && was >= fastOwed()) { toast('Everything is already made up'); return; }
    setFast(d, on1); fasting(root); still(root); scrollTo(0, y);
    if (on1) { const n = fastDone(), t = $$('.tiles .on', root).at(-1); t?.classList.add('new'); if (n >= fastOwed()) return moment({ f: 1, t: 'Every fast made up', p: `All ${num(n)} of them. Alhamdulillah.` }); const nt = fastNote(d, S.off); toast(nt || `${pl(n, 'fast')} made up`, () => { setFast(d, false); fasting(root); still(root); }); }
  };
  const shift = (k) => { const [y, m] = month.split('-').map(Number); month = iso(new Date(y, m - 1 + k, 1)).slice(0, 7); $('#calbox').innerHTML = cal(); };
  return {
    today() { tog(today()); }, day(b) { tog(b.dataset.d); }, mprev() { shift(-1); }, mnext() { shift(1); },
    wd(b) { const v = +b.dataset.v, a = S.fast.wd || []; S.fast.wd = a.includes(v) ? a.filter((x) => x !== v) : [...a, v]; save(); b.setAttribute('aria-pressed', S.fast.wd.includes(v)); },
    edit() {
      let sets = S.fast.sets.map((s) => ({ ...s })), before = S.fast.before;
      const pull = () => { sets.forEach((s, k) => { if ($(`#sd${k}`)) { s.days = val(`sd${k}`); s.label = $(`#sl${k}`).value.trim(); } }); if ($('#bf')) before = val('bf'); };
      const draw = () => {
        const w = sheet(`<div class="stack">${sets.map((s, k) => `<div class="card" style="padding:12px 14px"><input class="in" id="sl${k}" maxlength="40" value="${esc(s.label)}" placeholder="Name (optional)" aria-label="List name">${stepper(`sd${k}`, 'Days', s.days)}${sets.length > 1 ? `<button class="link" data-do="rm" data-k="${k}">${ic('trash', 's')} Remove this list</button>` : ''}</div>`).join('')}
          <button class="btn ghost sm" data-do="addset">${ic('plus', 's')} Add another list</button><div class="card" style="padding:6px 14px">${stepper('bf', 'Already made up', before, 'Before you used this app')}</div></div><div class="stack gap"><button class="btn" data-do="ok">Save</button><button class="btn ghost" data-do="clear">Remove all fasts</button></div>`, {
          ...steps(() => {}), addset() { pull(); sets.push({ id: uid(), label: '', days: 0 }); draw(); }, rm(b) { pull(); sets.splice(+b.dataset.k, 1); draw(); },
          ok() { pull(); sets = sets.filter((s) => s.days > 0); if (!sets.length) { toast('Enter at least one day'); return; } S.fast = { ...S.fast, sets, before }; save(); closeSheet(); fasting(root); still(root); toast('Saved'); },
          clear() { closeSheet(); confirm('Remove all fasts?', 'This clears your number and every fast you’ve marked.', 'Remove them', () => { S.fast = null; S.flog = {}; save(); fasting(root); }, true); },
        }, { title: 'Edit my fasts' });
        $$('.sheetwrap').slice(0, -1).forEach((x) => x.remove()); w.classList.add('in'); document.body.classList.add('locked');
      };
      draw();
    },
  };
};
