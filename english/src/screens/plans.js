import { S, save } from '../core/store.js';
import { PLANS, ORDER, remaining, finishDays, target, left, pileOrder, PN, CAP } from '../core/plans.js';
import { today, addDays, fmtMY, span, spanS, fmtG, parse } from '../core/dates.js';
import { head, ic, on, num, pl, toast, $ } from '../core/ui.js';
import { still, player } from '../core/scenes.js';

const withOpts = (id) => ({ id, opts: { ...PLANS[id].opts, ...(id === 'date' ? { by: addDays(today(), 365) } : {}), ...(S.plan?.id === id ? S.plan.opts : {}) } });
const est = (p) => { const s = span(finishDays(p, S.qada, today())); return p.id === 'slow' ? `As little as ${s}, if you climb all the way` : `About ${s}`; };

export function plans(root) {
  if (!S.qada || !remaining(S.qada)) { location.hash = '#/count'; return; }
  const card = (id) => `<a class="plan" href="#/plan/${id}">${still(id)}<div class="pb"><span class="tag">${S.plan?.id === id ? 'Your plan now' : PLANS[id].tag}</span><h2>${PLANS[id].name}</h2><p class="soft" style="margin-top:4px">${PLANS[id].line}</p><p style="margin-top:10px;font-weight:600">${est(withOpts(id))}</p></div></a>`;
  const mini = (id) => `<a class="mini" href="#/plan/${id}">${still(id)}<span><h3>${PLANS[id].name}</h3><span class="soft small">${S.plan?.id === id ? 'Your plan now' : PLANS[id].line}</span></span></a>`;
  root.innerHTML = `${head({ title: 'How will you make them up?', sub: `${num(remaining(S.qada))} prayers. Choose the way that appeals to you. You can switch at any time and keep everything you’ve made up.`, back: '#/prayer' })}<main class="wrap enter">
    ${ORDER.filter((i) => PLANS[i].main).map(card).join('')}<h2 class="sect">Five more ways</h2>${ORDER.filter((i) => !PLANS[i].main).map(mini).join('')}</main>`;
}

const DAYN = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 0]];
export function plan(root, id) {
  if (!PLANS[id] || !S.qada || !remaining(S.qada)) { location.hash = '#/prayer'; return; }
  const p = withOpts(id), M = PLANS[id], T = today(), q = S.qada;
  const range = (k, min, max, step, label) => `<div class="field"><label for="rg">${label}</label><input type="range" id="rg" min="${min}" max="${max}" step="${step}" value="${p.opts[k]}" data-k="${k}"></div>`;
  const chip = (k, vals) => `<div class="chips g${vals.length}">${vals.map(([n, v]) => `<button class="chip" data-do="set" data-k="${k}" data-v="${v}" aria-pressed="${String(p.opts[k]) === String(v)}">${n}</button>`).join('')}</div>`;
  const ctl = () => ({
    slow: () => `<div class="field"><span class="lab">Prayers a day to begin with</span>${chip('level', [['1', 1], ['2', 2], ['3', 3], ['5', 5]])}</div>`,
    snowball: () => range('pace', 1, 30, 1, 'Prayers a day'), road: () => range('pace', 1, 30, 1, 'Prayers a day'),
    sitting: () => `<div class="field"><span class="lab">Missed days in one sitting</span>${chip('sets', [['1 day', 1], ['2 days', 2], ['3 days', 3]])}</div><div class="field"><span class="lab">Your quiet time</span>${chip('when', ['After Fajr', 'Midday', 'After Maghrib', 'After Isha'].map((x) => [x, x])).replace('g4', 'g2')}</div>`,
    weekend: () => `<div class="field"><span class="lab">Your free days</span><div class="chips g7">${DAYN.map(([n, v]) => `<button class="chip" data-do="wd" data-v="${v}" aria-pressed="${p.opts.days.includes(v)}">${n}</button>`).join('')}</div></div><div class="field"><span class="lab">Missed days on each free day</span>${chip('sets', [['1 day', 1], ['2 days', 2], ['3 days', 3], ['5 days', 5]])}</div>`,
    week: () => range('quota', 5, 150, 5, 'Prayers a week'),
    date: () => `<div class="field"><label for="by">Finish by</label><input class="in" type="date" id="by" min="${addDays(T, 1)}" max="${addDays(T, 36500)}" value="${p.opts.by}"></div>`,
  }[id]?.() || '');
  const outs = () => {
    const f = finishDays(p, q, T), t = target(p, q, T);
    const a = { double: ['5 a day', 'one missed day'], slow: [`${p.opts.level} a day`, 'to begin with'], week: [`${p.opts.quota} a week`, `about ${num(p.opts.quota / 7)} a day`], weekend: [`${5 * p.opts.sets} and 1`, 'free days, other days'] }[id] || [`${t} a day`, `${num(t * 7)} a week`];
    if (id === 'double' && t < 5) a[0] = `${t} a day`;
    return `<div><b>${a[0]}</b><span>${a[1]}</span></div><div><b>${spanS(f)}</b><span>around ${fmtMY(addDays(T, f))}</span></div>`;
  };
  const hint = () => {
    const t = target(p, q, T);
    if (id === 'slow') return `The finish date assumes a good week every week, climbing to ${CAP} a day. A slower pace takes longer, and that’s fine.`;
    if (id === 'date' && t > 25) return `That’s ${num(t)} prayers a day. Most people find more than 25 very hard to keep up. A later date would be kinder.`;
    if (id === 'snowball') return `Your order: ${pileOrder(q).map((k) => PN[k]).join(', ')}.`;
    if (id === 'road') return `${num(Math.max(1, remaining(q) + 0) / 1452 < 1 ? Math.round(1452 / remaining(q)) : remaining(q) / 1452)} ${remaining(q) < 1452 ? 'poles for each prayer' : 'prayers for each pole, roughly'}.`;
    if (id === 'week') return '';
    if (id === 'weekend' && !p.opts.days.length) return 'Choose at least one free day.';
    if (id === 'weekend') return '';
    if (id === 'date') return 'If you miss a day, its prayers are spread over the days you have left.';
    return 'You have two rest days every week. Using them doesn’t change your plan, it only moves the finish a little.';
  };
  root.innerHTML = `${head({ title: M.name, sub: M.line, back: '#/plans' })}<main class="wrap"><section class="card" style="padding:0 0 16px;overflow:hidden" id="play"></section>
    <section class="card stack"><h2>Your numbers</h2><div id="ctl" class="stack">${ctl()}</div><div class="out" id="out">${outs()}</div><p class="soft small" id="hint">${hint()}</p></section>
    <section class="card"><h2 style="margin-bottom:14px">How it works</h2><ol class="how">${M.steps.map((s) => `<li><span>${s}</span></li>`).join('')}</ol></section>
    <section class="card"><h2 style="margin-bottom:12px">A good fit if</h2><ul class="ticks">${M.fit.map((s) => `<li>${ic('check', 's')}<span>${s}</span></li>`).join('')}</ul></section></main>
    <div class="foot"><button class="btn" data-do="start" id="go">${S.plan?.id === id ? 'Save changes' : `Start ${M.name}`}</button></div>`;
  player($('#play'), id);
  const pct = () => { const r = $('#rg'); if (r) r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min)) * 100}%`); };
  const upd = () => { $('#out').innerHTML = outs(); $('#hint').textContent = hint(); $('#go').disabled = id === 'weekend' && !p.opts.days.length; pct(); };
  pct();
  root.oninput = (e) => { if (e.target.id === 'rg') p.opts[e.target.dataset.k] = +e.target.value; if (e.target.id === 'by' && e.target.value > T) p.opts.by = e.target.value; upd(); };
  on(root, {
    set(b) { const v = b.dataset.v; p.opts[b.dataset.k] = /^\d+$/.test(v) ? +v : v; $('#ctl').innerHTML = ctl(); upd(); },
    wd(b) { const v = +b.dataset.v; p.opts.days = p.opts.days.includes(v) ? p.opts.days.filter((x) => x !== v) : [...p.opts.days, v]; $('#ctl').innerHTML = ctl(); upd(); },
    start() { const same = S.plan?.id === id; S.plan = { id, opts: p.opts, since: same ? S.plan.since : T, ...(id === 'slow' ? { reviewed: same && S.plan.opts.level === p.opts.level ? S.plan.reviewed : T } : {}) }; S.planNote = null; save(); location.hash = '#/prayer'; toast(same ? 'Plan updated' : `${M.name} starts today`); },
  });
}
