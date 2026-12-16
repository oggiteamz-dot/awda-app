/* Setting the qada count. Typing it in comes first; "I'm not sure" sits beside it and opens the questionnaire. */
import { S, save } from '../core/store.js';
import { P, PN, total, sum, estimate, made } from '../core/plans.js';
import { today, addDays, fmtG, fmtH, toHijri, fromHijri, diffDays } from '../core/dates.js';
import { head, ic, on, num, pl, toast, $, stepper, steps, val, confirm } from '../core/ui.js';

let mode = 'days';
const zero = () => ({ f: 0, d: 0, a: 0, m: 0, i: 0 });
function commit(owed, src, calc) {
  const had = !!S.qada;
  S.qada = { owed, done: S.qada ? Object.fromEntries(P.map((k) => [k, Math.min(S.qada.done[k], owed[k])])) : zero(), src, calc };
  if (S.plan?.id === 'date' && S.plan.opts.by < today()) S.plan = null;
  save(); location.hash = S.plan || !sum(owed) ? '#/prayer' : '#/plans'; toast(had ? 'Your count is updated' : 'Your count is saved');
}

export function count(root) {
  const q = S.qada, same = q && P.every((k) => q.owed[k] === q.owed.f);
  if (q && !same) mode = 'each';
  const dd = q && same ? q.owed.f : 0, y = Math.floor(dd / 365), m = Math.floor((dd % 365) / 30), d = (dd % 365) % 30;
  const draw = () => {
    root.innerHTML = `${head({ title: 'How many did you miss?', back: '#/prayer', sub: 'A close number is fine. You can change it whenever you like.' })}<main class="wrap">
      <section class="card"><div class="between" style="margin-bottom:14px"><div class="seg grow"><button data-do="mode" data-m="days" aria-pressed="${mode === 'days'}">Whole days</button><button data-do="mode" data-m="each" aria-pressed="${mode === 'each'}">Each prayer</button></div></div>
      ${mode === 'days' ? stepper('y', 'Years', y) + stepper('m', 'Months', m) + stepper('d', 'Days', d) : P.map((k) => stepper(`e_${k}`, PN[k], q?.owed[k] || 0)).join('')}
      <div class="between" style="margin-top:14px;padding-top:16px;border-top:1px solid var(--line)"><div class="big num" id="tot" style="font-size:36px">0</div><a class="btn sm ghost inl" style="white-space:nowrap" href="#/notsure">${ic('info', 's')} I’m not sure</a></div><p class="soft small" id="basis" style="margin-top:6px"></p></section>
      ${q && made(q) ? `<p class="note">You’ve already made up ${num(made(q))}. Put in the full count you started with. What you’ve made up stays counted.</p>` : ''}
      <button class="btn" data-do="ok" id="ok">Save my count</button>
      ${q ? '<button class="btn ghost" data-do="clear">Remove my count</button>' : ''}</main>`;
    calc();
  };
  const read = () => { if (mode === 'each') return Object.fromEntries(P.map((k) => [k, val(`e_${k}`)])); const n = val('y') * 365 + val('m') * 30 + val('d'); return Object.fromEntries(P.map((k) => [k, n])); };
  const calc = () => { const o = read(), t = sum(o); $('#tot').textContent = num(t); $('#basis').textContent = mode === 'days' ? `prayers: ${pl(o.f, 'day')} × 5. A year counts as 365, a month as 30.` : 'prayers in all'; $('#ok').disabled = !t; };
  draw(); root.oninput = calc;
  on(root, { ...steps(calc), mode(b) { mode = b.dataset.m; draw(); }, ok() { commit(read(), 'manual'); },
    clear() { confirm('Remove your count?', 'This clears the number, the prayers you’ve made up and your plan. Your daily five stay as they are.', 'Remove it', () => { S.qada = null; S.plan = null; S.planNote = null; S.qlog = {}; if (S.seen.owe) S.seen.owe = {}; save(); location.hash = '#/prayer'; }, true); } });
}

/* ── I'm not sure ───────────────────────────────────────────────────────── */
const F = [['Never', 1, 'or almost never'], ['Sometimes', 0.75, 'about 1 in 4'], ['Often', 0.25, 'about 3 in 4'], ['Always', 0, 'nothing to make up']];
let A = null, st = 0, adj = 0;
const fresh = () => ({ gender: '', birth: '', obliged: '', started: '', now: false, missed: { f: null, d: null, a: null, m: null, i: null }, each: false, menses: 0, less: 0 });
const obligedFrom = () => { const h = toHijri(A.birth, S.off); return fromHijri(h.y + (A.gender === 'f' ? 9 : 15), h.m, h.d, S.off); };

export function notsure(root) {
  if (!A) { A = fresh(); st = 0; adj = 0; }
  const list = ['gender', 'birth', 'obliged', 'started', 'missed', ...(A.gender === 'f' ? ['menses'] : []), 'result'];
  const id = list[Math.min(st, list.length - 1)], T = today();
  const res = () => estimate({ gender: A.gender, obliged: A.obliged, started: A.now ? T : A.started, missed: A.missed, menses: A.menses, less: A.less });
  const Qs = {
    gender: { t: 'Are you a man or a woman?', s: 'Prayer becomes obligatory at different ages, so the count starts at a different time.', h: () => ['m', 'f'].map((g) => `<button class="opt" data-do="g" data-g="${g}" aria-pressed="${A.gender === g}">${g === 'm' ? 'Man' : 'Woman'}</button>`).join(''), ok: () => A.gender },
    birth: { t: 'When were you born?', s: 'Used only to work out when prayer became obligatory for you.', h: () => `<div class="field"><label for="b">Date of birth</label><input class="in" type="date" id="b" min="1920-01-01" max="${T}" value="${A.birth}"></div>`, ok: () => A.birth && A.birth < T && A.birth >= '1920-01-01' },
    obliged: { t: 'When did prayer become obligatory for you?', s: `We’ve put in the day you turned ${A.gender === 'f' ? 9 : 15} in lunar years. If you know you reached maturity earlier, change it.`, h: () => `<div class="field"><label for="o">Obligatory from</label><input class="in" type="date" id="o" min="${A.birth}" max="${T}" value="${A.obliged}"><small id="oh">${A.obliged ? fmtH(A.obliged, S.off) : ''}</small></div>${A.obliged > T ? '<p class="note">By that date prayer isn’t obligatory yet, so there’s nothing to make up.</p>' : ''}`, ok: () => A.obliged && A.obliged >= A.birth && A.obliged < T },
    started: { t: 'When did you start praying regularly?', s: 'The month is enough. Any day in it will do.', h: () => `<button class="opt" data-do="now" aria-pressed="${A.now}"><span>I’m starting now<small>or I don’t pray regularly yet</small></span></button><div class="field"><label for="s">Or pick a date</label><input class="in" type="date" id="s" min="${A.obliged}" max="${T}" value="${A.started}"></div>`, ok: () => A.now || (A.started && A.started >= A.obliged && A.started <= T) },
    missed: { t: 'Before that, how often did you pray?', s: `From ${fmtG(A.obliged || T)} to ${A.now ? 'today' : fmtG(A.started || T)}.`, h: () => (A.each ? P.map((k) => `<div class="field"><span class="lab">${PN[k]}</span><div class="chips g4">${F.map(([n, v]) => `<button class="chip" data-do="mk" data-k="${k}" data-v="${v}" aria-pressed="${A.missed[k] === v}">${n}</button>`).join('')}</div></div>`).join('') : F.map(([n, v, s]) => `<button class="opt" data-do="ma" data-v="${v}" aria-pressed="${P.every((k) => A.missed[k] === v)}"><span>${n}<small>${s}</small></span></button>`).join('')) + `<button class="link" data-do="each">${A.each ? 'Use one answer for all five' : 'Answer for each prayer separately'}</button>`, ok: () => P.every((k) => A.missed[k] !== null) },
    menses: { t: 'How many days does your period usually last?', s: 'Prayers in those days aren’t owed, so they’re taken off your count.', h: () => stepper('mn', 'Days a month', A.menses, 'An average is fine'), ok: () => A.menses <= 10 },
    result: { t: 'Here’s your estimate', s: 'Check each line. You can go back and change any answer.', h: () => { const r = res(); const tt = adjT(r); return `<section class="card"><div style="text-align:center"><div class="big num">${num(tt)}</div><p class="soft" style="margin-top:4px">prayers to make up</p></div>
        <div class="calc" style="margin-top:16px"><div><span>Days from obligation until you prayed regularly<small>${fmtG(A.obliged, 1)} to ${A.now ? 'today' : fmtG(A.started, 1)}</small></span><b class="num">${num(r.days)}</b></div>
        ${r.off ? `<div><span>Days of your period<small>${A.menses} in each lunar month</small></span><b class="num">− ${num(r.off)}</b></div>` : ''}
        ${r.less ? `<div><span>Days you took off</span><b class="num">− ${num(r.less)}</b></div>` : ''}
        ${P.map((k) => `<div><span>${PN[k]}<small>${num(r.net)} days × ${Math.round(A.missed[k] * 100)}% missed</small></span><b class="num">${num(r.owed[k])}</b></div>`).join('')}</div>
        </section><section class="card">${stepper('ls', 'Take off days', A.less, 'Long stretches you know you prayed, or days it wasn’t owed')}</section>
        <p class="note">If you’re torn between two numbers, the smaller one, the one you’re certain of, is enough. You can always add more later.</p>`; }, ok: () => res().total > 0 },
  };
  const adjT = (r) => r.total;
  const q = Qs[id];
  const draw = () => {
    root.innerHTML = `${head({ title: q.t, sub: q.s, back: '#/count', extra: `<div class="pbar" role="img" aria-label="Step ${st + 1} of ${list.length}">${list.map((_, k) => `<i class="${k <= st ? 'on' : ''}"></i>`).join('')}</div>` })}<main class="wrap"><div class="${id === 'result' ? 'stack' : 'card stack'}">${q.h()}</div></main>
    <div class="foot">${st ? `<button class="btn quiet back" data-do="prev" aria-label="Back a step">${ic('prev')}</button>` : ''}<button class="btn" data-do="next" id="nx" ${q.ok() ? '' : 'disabled'}>${id === 'result' ? 'Use this count' : 'Next'}</button></div>`;
  };
  const chk = () => { $('#nx').disabled = !q.ok(); };
  const go = () => { if (id === 'birth') { A.obliged = obligedFrom(); } if (id === 'obliged' && A.started && A.started < A.obliged) A.started = ''; st++; scrollTo(0, 0); notsure(root); };
  draw();
  root.oninput = (e) => {
    const v = e.target.value;
    if (e.target.id === 'b') A.birth = v; if (e.target.id === 'o') { A.obliged = v; if (v) $('#oh').textContent = fmtH(v, S.off); }
    if (e.target.id === 's') { A.started = v; A.now = false; $('.opt', root)?.setAttribute('aria-pressed', 'false'); }
    if (e.target.id === 'mn') A.menses = val('mn'); if (e.target.id === 'ls') return;
    chk();
  };
  root.onchange = (e) => { if (e.target.id === 'ls') { A.less = val('ls'); draw(); } };
  const st2 = steps(() => { if ($('#mn')) A.menses = val('mn'); if ($('#ls')) { A.less = val('ls'); const y = scrollY; draw(); scrollTo(0, y); } chk(); });
  on(root, { ...st2, g(b) { A.gender = b.dataset.g; A.menses = A.gender === 'f' ? A.menses || 6 : 0; go(); }, now() { A.now = true; A.started = ''; go(); },
    ma(b) { P.forEach((k) => { A.missed[k] = +b.dataset.v; }); go(); }, mk(b) { A.missed[b.dataset.k] = +b.dataset.v; draw(); }, each() { A.each = !A.each; draw(); },
    prev() { st--; notsure(root); scrollTo(0, 0); },
    next() { if (id !== 'result') return go(); const r = res(); const o = r.owed, calc = { ...A }; A = null; commit(o, 'estimate', calc); } });
}
export const resetNotsure = () => { A = null; };
