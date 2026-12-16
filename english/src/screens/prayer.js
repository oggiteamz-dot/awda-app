import { S, save, dayOf, setPrayed, qOf, qTotal, logQada, review } from '../core/store.js';
import { P, PN, PLANS, DAILY, left, made, total, remaining, nextUp, nextN, pileOrder, target, finishDays, weekStart } from '../core/plans.js';
import { today, addDays, fmtG, fmtH, monthName, parse, iso, span, spanS, diffDays, fmtMY } from '../core/dates.js';
import { head, gear, ic, on, num, pl, toast, sheet, closeSheet, $, $$, reduced, steps, stepper, val } from '../core/ui.js';
import { rosette, ARCH } from '../core/ornament.js';

const archBtn = (k, n, v, d) => `<button class="arch" data-do="pray" data-n="${n}" data-day="${d}" aria-pressed="${!!v}" aria-label="${PN[k]} prayed"><svg class="a" viewBox="0 0 54 73" preserveAspectRatio="none" aria-hidden="true"><path d="${ARCH}" vector-effect="non-scaling-stroke"/></svg>${ic('check')}${PN[k]}</button>`;
export const five = (d) => `<div class="five">${P.map((k, n) => archBtn(k, n, dayOf(d)[n], d)).join('')}</div>`;

let month = null;
export function prayer(root) {
  review();
  const d = today(); month ||= d.slice(0, 7);
  const n = dayOf(d).filter(Boolean).length;
  root.innerHTML = `${head({ title: 'Prayer', sub: fmtH(d, S.off), right: gear })}<main class="wrap enter">
    <section class="card"><div class="between"><h2>Today</h2><span class="soft num" id="cnt">${n} of 5</span></div>${five(d)}${S.qada && remaining(S.qada) && S.plan ? todayQada(d) : ''}</section>
    ${body(d)}
    <section class="card" id="calbox">${calendar()}</section>
    ${S.qada ? rules() : ''}</main>`;
  on(root, acts(root));
}

function todayQada(d) {
  const q = S.qada, t = target(S.plan, q, d, qTotal(d)), done = qTotal(d), l = left(q), id = S.plan.id;
  const sugg = id === 'snowball' ? pileOrder(q)[0] : id === 'double' ? P.find((k) => l[k] && !(qOf(d)[k] > 0)) : nextUp(q);
  let line, frac = t ? done / t : 1, right = `${done} of ${t}`;
  if (id === 'week') { const wk = weekDone(d), quota = Math.min(S.plan.opts.quota, remaining(q) + wk); frac = wk / quota; right = `${wk} of ${quota} this week`; line = wk >= quota ? 'This week’s number is done.' : `${pl(quota - wk, 'prayer')} to go by Sunday night.`; }
  else if (done >= t) line = 'Done for today. Anything more is extra.';
  else if (id === 'double') line = 'After each prayer, one more of the same.';
  else if (id === 'sitting') line = `${S.plan.opts.when}: ${pl(t, 'prayer')} in a row.`;
  else if (id === 'snowball') line = `All to ${PN[sugg]} until it’s cleared.`;
  else line = `Next one is ${PN[sugg]}.`;
  return `<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--line)"><div class="between"><h3>Make up</h3><span class="soft num">${right}</span></div>
    <div class="meter g" style="margin:9px 0 8px"><i style="width:${Math.min(100, frac * 100)}%"></i></div><p class="soft">${line}</p>
    <div class="qrow">${P.map((k) => (l[k] || qOf(d)[k] ? `<button class="qb ${k === sugg && (id === 'week' || done < t) ? 'next' : ''}" data-do="q" data-k="${k}" ${l[k] ? '' : 'disabled'} aria-label="Add one made-up ${PN[k]}. ${qOf(d)[k] || 0} today">${qOf(d)[k] ? `${qOf(d)[k]}<small>${PN[k]}</small>` : `${ic('plus', 's')}<small>${PN[k]}</small>`}</button>` : `<span class="qb off">${ic('check', 's')}<small>${PN[k]}</small></span>`)).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm quiet" data-do="fullday">Add a full day</button><button class="btn sm quiet" data-do="many">Add several</button></div></div>`;
}
const weekDone = (d) => { let n = 0; for (let s = weekStart(d); s <= d; s = addDays(s, 1)) n += qTotal(s); return n; };
const restLeft = (d) => { // days this week that missed the target, before today
  if (!S.plan || !DAILY.includes(S.plan.id)) return null; let used = 0;
  for (let s = weekStart(d) > S.plan.since ? weekStart(d) : S.plan.since; s < d; s = addDays(s, 1)) if (!qTotal(s)) used++;
  return Math.max(0, 2 - used);
};

function body(d) {
  if (!S.qada) return `<section class="card stack"><div><h2>Prayers you missed</h2><p class="soft" style="margin-top:6px">Enter how many you’d like to make up, then choose a way to do it that suits your life.</p></div>
    <a class="btn" href="#/count">Set my count</a></section>`;
  const q = S.qada, rem = remaining(q), m = made(q), tot = total(q);
  if (!S.plan && rem) return `<section class="card stack"><div><h2>${num(rem)} to make up</h2><p class="soft" style="margin-top:6px">Your count is saved. Now choose how you want to pay it back.</p></div><a class="btn" href="#/plans">Choose a plan</a></section>`;
  if (!rem) return `<section class="card stack" style="justify-items:center;text-align:center">${rosette(1, { size: 190, label: 'All complete' })}<h2>All made up</h2><p class="soft">Alhamdulillah. If you remember more later, you can add them to your count.</p><a class="btn ghost" href="#/count">Edit my count</a></section>`;
  const l = left(q), id = S.plan.id, fin = finishDays(S.plan, q, d), rest = restLeft(d), ord = id === 'snowball' ? pileOrder(q) : null;
  const nt = S.planNote;
  return `${nt ? `<section class="note between"><span>${nt.now > nt.was ? `You met it on ${nt.hit} of 7 days, so this week goes up to ${nt.now} a day.` : nt.now < nt.was ? `Last week was a heavy one. This week is ${nt.now} a day.` : `Staying at ${nt.now} a day this week. Steady is good.`}</span><button class="ib" style="background:none;color:inherit;margin:-8px -10px -8px 0" data-do="noted" aria-label="Dismiss">${ic('close', 's')}</button></section>` : ''}
  <section class="card"><div class="between"><h2>${PLANS[id].name}</h2><button class="ib flat" data-do="hide" aria-label="${S.hide ? 'Show' : 'Hide'} the numbers">${ic(S.hide ? 'eyeoff' : 'eye')}</button></div>
    ${id === 'road' ? road(m, tot) : `<div style="display:grid;justify-items:center;margin:12px 0 14px">${rosette(m / tot, { size: 230, label: `${Math.round((m / tot) * 100)} percent made up` })}</div>`}
    <div style="text-align:center"><div class="big num">${num(m)}</div><p class="soft" style="margin-top:4px">${m === 1 ? 'prayer' : 'prayers'} made up${S.hide ? '' : ` of ${num(tot)}`}</p></div>
    ${S.hide ? '' : `<div class="out" style="margin-top:16px"><div><b>${id === 'slow' ? `${S.plan.opts.level} a day` : spanS(fin)}</b><span>${id === 'slow' ? `${spanS(fin)} if every week goes well` : 'left at this pace'}</span></div><div><b>${fmtMY(addDays(d, fin))}</b><span>${rest === null ? (id === 'date' ? 'your date' : 'likely finish') : rest ? `${pl(rest, 'rest day')} left` : 'rest days used'}</span></div></div>
    <div style="margin-top:16px">${(ord ? [...ord, ...P.filter((k) => !l[k])] : P).filter((k) => q.owed[k]).map((k) => `<div class="pile"><b>${PN[k]}</b><div class="meter ${ord?.[0] === k ? 'g' : ''}"><i style="width:${(Math.min(q.done[k], q.owed[k]) / q.owed[k]) * 100}%"></i></div><span class="num">${l[k] ? `${num(l[k])} left` : 'cleared'}</span></div>`).join('')}</div>
    ${ord ? `<p class="note" style="margin-top:12px">${mileText(ord[0])}</p>` : ''}`}
    <div class="row" style="margin-top:16px"><a class="btn sm ghost" href="#/plans">Change plan</a><a class="btn sm ghost" href="#/count">Edit count</a></div></section>`;
}
const mile = (k) => { const q = S.qada, size = Math.max(1, Math.ceil(q.owed[k] / 10)); return { size, n: Math.floor(q.done[k] / size), to: Math.min(q.owed[k], (Math.floor(q.done[k] / size) + 1) * size) - q.done[k] }; };
const mileText = (k) => { const m = mile(k); return `${PN[k]}: ${pl(m.to, 'prayer')} to ${m.n >= 9 ? 'clear the whole pile' : `milestone ${m.n + 1} of 10`}.`; };

function road(m, tot) {
  const pole = Math.floor((m / tot) * 1452), nx = Math.min(1452, (Math.floor(pole / 100) + 1) * 100), need = Math.max(1, Math.ceil((nx / 1452) * tot) - m), e = m / tot;
  const pt = (u) => [24 + u * 272, 96 - u * 34 + Math.sin(u * Math.PI * 2.2) * 17];
  const line = (to) => Array.from({ length: 61 }, (_, k) => pt((k / 60) * to)).map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  let o = ''; for (let k = 0; k <= 14; k++) { const [x, y] = pt(k / 14.52), p = pole >= k * 100; o += `<path d="M${x} ${y - 11}v-20" stroke="${p ? 'var(--gold)' : 'var(--line)'}" stroke-width="2.4" stroke-linecap="round"/>`; }
  const [x, y] = pt(e);
  return `<div class="stage" style="margin:12px 0 16px"><svg viewBox="0 0 320 146" role="img" aria-label="Pole ${pole} of 1452"><path d="${line(1)}" fill="none" stroke="var(--card)" stroke-width="18" stroke-linecap="round"/><path d="${line(Math.max(.002, e))}" fill="none" stroke="var(--acc)" stroke-width="6" stroke-linecap="round"/>${o}<circle cx="${x}" cy="${y}" r="8.500" fill="#fff" stroke="var(--acc)" stroke-width="4"/><text x="22" y="136" font-size="13" font-weight="600" fill="var(--ink)">Najaf</text><text x="298" y="136" text-anchor="end" font-size="13" font-weight="600" fill="var(--ink)">Karbala</text></svg></div>
    <p class="note" style="margin-bottom:16px;text-align:center">You’re at <b>pole ${num(pole)}</b>. ${pole >= 1400 ? 'Karbala is in sight.' : `${pl(need, 'more prayer')} to pole ${num(nx)}.`}</p>`;
}

export function calendar() {
  const [y, m] = month.split('-').map(Number), first = new Date(y, m - 1, 1), lead = (first.getDay() + 6) % 7, len = new Date(y, m, 0).getDate(), t = today();
  return `<div class="between"><h2>${monthName(m - 1)} ${y}</h2><span class="row" style="gap:6px"><button class="ib flat" data-do="mprev" aria-label="Month before">${ic('prev')}</button><button class="ib flat" data-do="mnext" aria-label="Month after" ${month >= t.slice(0, 7) ? 'disabled style="opacity:.35"' : ''}>${ic('next')}</button></span></div>
  <div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}${'<em></em>'.repeat(lead)}${Array.from({ length: len }, (_, k) => { const s = iso(new Date(y, m - 1, k + 1)), c = dayOf(s).filter(Boolean).length; return `<button data-do="day" data-d="${s}" class="${c === 5 ? 'full' : c ? 'part' : ''} ${s === t ? 'now' : ''}" ${s > t ? 'disabled' : ''} aria-label="${fmtG(s)}, ${c} of 5 prayed${qTotal(s) ? `, ${qTotal(s)} made up` : ''}">${k + 1}${qTotal(s) ? '<u></u>' : ''}</button>`; }).join('')}</div>
  <p class="small soft" style="margin-top:12px">Filled days have all five. A gold dot means you made up prayers that day. Tap any day to fix it.</p>`;
}
const rules = () => `<section class="card"><h3>Good to know</h3><ul class="ticks" style="margin-top:12px">
  <li>${ic('check', 's')}<span>You can make up any prayer at any hour. A missed Fajr can be prayed at noon or at night.</span></li>
  <li>${ic('check', 's')}<span>Days can be in any order. Within one missed day, Dhuhr comes before Asr and Maghrib before Isha.</span></li>
  <li>${ic('check', 's')}<span>Dhuhr, Asr and Isha missed while travelling are made up short, two units each, even when you’re home.</span></li>
  <li>${ic('check', 's')}<span>Not sure of the number? The smaller number, the one you’re certain of, is enough.</span></li></ul><a class="link" style="margin-top:8px" href="#/about">Where this comes from ${ic('next', 's')}</a></section>`;

const acts = (root) => ({
  pray(b) { const n = +b.dataset.n, v = !dayOf(b.dataset.day)[n]; setPrayed(b.dataset.day, n, v); b.setAttribute('aria-pressed', v); const c = dayOf(b.dataset.day).filter(Boolean).length; $('#cnt').textContent = `${c} of 5`; $('#calbox').innerHTML = calendar(); },
  q(b) { add(root, [b.dataset.k]); },
  fullday() { const l = left(S.qada); add(root, P.filter((k) => l[k])); },
  many() { bulk(root, today()); },
  noted() { S.planNote = null; save(); prayer(root); still(root); },
  hide() { S.hide = !S.hide; save(); prayer(root); still(root); },
  mprev() { const [y, m] = month.split('-').map(Number); month = iso(new Date(y, m - 2, 1)).slice(0, 7); $('#calbox').innerHTML = calendar(); },
  mnext() { const [y, m] = month.split('-').map(Number); month = iso(new Date(y, m, 1)).slice(0, 7); $('#calbox').innerHTML = calendar(); },
  day(b) { daySheet(root, b.dataset.d); },
});
const still = (root) => $$('.enter', root).forEach((e) => e.classList.remove('enter'));

function add(root, keys, d = today()) {
  const before = snapshot(), y = scrollY; const n = logQada(d, keys); if (!n) return;
  const ev = passed(before); prayer(root); still(root); scrollTo(0, y);
  if (keys.length === 1) $(`.qb[data-k="${keys[0]}"]`, root)?.classList.add('pop');
  if (ev) return moment(ev);
  toast(n === 1 ? `One ${PN[keys[0]]} made up` : `${pl(n, 'prayer')} made up`, () => { logQada(d, keys, -1); prayer(root); still(root); });
}
const snapshot = () => ({ l: left(S.qada), m: made(S.qada), mi: Object.fromEntries(P.map((k) => [k, mile(k).n])) });
function passed(b) {
  const q = S.qada, l = left(q), tot = total(q), m = made(q);
  if (b.m < tot && m >= tot) return { f: 1, t: 'Every one of them', p: `All ${num(tot)} prayers made up. Alhamdulillah.` };
  const c = P.find((k) => b.l[k] && !l[k]); if (c) return { f: m / tot, t: `${PN[c]} is cleared`, p: `You’ve made up every ${PN[c]} in your count: ${num(q.owed[c])} of them.` };
  if (S.plan?.id === 'road') { const a = Math.floor((b.m / tot) * 14.52), z = Math.floor((m / tot) * 14.52); if (z > a && tot >= 290) return { f: m / tot, t: `Pole ${num(z * 100)}`, p: 'Another hundred poles behind you on the road to Karbala.' }; }
  if (S.plan?.id === 'snowball') { const k = P.find((x) => mile(x).n > b.mi[x] && q.owed[x] >= 50); if (k) return { f: m / tot, t: `${PN[k]}, milestone ${mile(k).n}`, p: `${num(q.done[k])} of ${num(q.owed[k])} made up.` }; }
  const a = Math.floor((b.m / tot) * 12), z = Math.floor((m / tot) * 12); if (z > a && tot >= 240 && S.plan?.id !== 'snowball') return { f: m / tot, t: `${num(m)} made up`, p: 'Four more tiles of your pattern are filled in.' };
  return null;
}
export function moment({ f, t, p }) {
  const w = document.createElement('div'); w.className = 'moment'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
  w.innerHTML = `${rosette(f, { size: 236 })}<h1>${t}</h1><p>${p}</p><button class="btn inl">Continue</button>`; document.body.append(w);
  if (!reduced()) $$('.on', w).forEach((x, k) => { x.style.animationDelay = `${k * 24}ms`; });
  const b = $('button', w); b.onclick = () => w.remove(); b.focus();
}

function bulk(root, d) {
  sheet(`<p class="soft">Add what you made up${d === today() ? ' today' : ` on ${fmtG(d)}`}, as many as you like.</p>${P.filter((k) => left(S.qada)[k]).map((k) => stepper(`b_${k}`, PN[k], 0, `${num(left(S.qada)[k])} left`)).join('')}<div class="stack gap"><button class="btn" data-do="ok">Add them</button></div>`, {
    ...steps(() => {}), ok() { const keys = P.flatMap((k) => Array(Math.min(left(S.qada)[k], $(`#b_${k}`) ? val(`b_${k}`) : 0)).fill(k)); closeSheet(); if (keys.length) add(root, keys, d); },
  }, { title: 'Add several' });
}

function daySheet(root, d) {
  const draw = () => {
    const missed = P.filter((_, n) => !dayOf(d)[n]), past = d < today();
    const w = sheet(`<p class="soft">${fmtH(d, S.off)}</p>${five(d)}
    ${S.qada ? `<h3 style="margin-top:22px">Made up that day</h3>${P.map((k) => `<div class="step"><label>${PN[k]}</label><div class="stepbox"><button data-do="less" data-k="${k}" aria-label="One less ${PN[k]}">${ic('minus')}</button><input readonly value="${qOf(d)[k] || 0}" aria-label="${PN[k]} made up"><button data-do="more" data-k="${k}" aria-label="One more ${PN[k]}">${ic('plus')}</button></div></div>`).join('')}` : ''}
    ${past && missed.length && diffDays(d, today()) < 60 ? `<div class="note" style="margin-top:16px">${missed.length === 5 ? 'None of the five is' : `${missed.map((k) => PN[k]).join(', ')} ${missed.length > 1 ? 'aren’t' : 'isn’t'}`} ticked here. If you missed ${missed.length > 1 ? 'them' : 'it'}, you can add ${missed.length > 1 ? 'them' : 'it'} to your count.<button class="btn sm ghost" style="margin-top:12px" data-do="owe">Add ${pl(missed.length, 'prayer')} to my count</button></div>` : ''}`, {
      pray(b) { const n = +b.dataset.n, v = !dayOf(d)[n]; setPrayed(d, n, v); draw(); prayer(root); still(root); },
      less(b) { logQada(d, [b.dataset.k], -1); draw(); prayer(root); still(root); }, more(b) { logQada(d, [b.dataset.k], 1); draw(); prayer(root); still(root); },
      owe() { S.qada ||= { owed: { f: 0, d: 0, a: 0, m: 0, i: 0 }, done: { f: 0, d: 0, a: 0, m: 0, i: 0 }, src: 'manual' }; S.seen.owe ||= {}; if (S.seen.owe[d]) { toast('Already added for that day'); return; } S.seen.owe[d] = 1; missed.forEach((k) => S.qada.owed[k]++); save(); closeSheet(); prayer(root); still(root); toast(`${pl(missed.length, 'prayer')} added to your count`); },
    }, { title: fmtG(d) });
    $$('.sheetwrap').slice(0, -1).forEach((x) => x.remove()); w.classList.add('in'); document.body.classList.add('locked');
  };
  draw();
}
