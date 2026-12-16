/* The qada engine. Pure functions, no screen and no storage, so every number can be tested. */
import { addDays, diffDays, parse } from './dates.js';

export const P = ['f', 'd', 'a', 'm', 'i'];
export const PN = { f: 'Fajr', d: 'Dhuhr', a: 'Asr', m: 'Maghrib', i: 'Isha' };
export const CAP = 15; // three missed days a day

export const left = (q) => Object.fromEntries(P.map((k) => [k, Math.max(0, q.owed[k] - q.done[k])]));
export const sum = (o) => P.reduce((n, k) => n + (o[k] || 0), 0);
export const total = (q) => sum(q.owed);
export const made = (q) => P.reduce((n, k) => n + Math.min(q.owed[k], q.done[k]), 0);
export const remaining = (q) => sum(left(q));

/** Next prayer to make up: keeps all five moving together, in the order of the day.
 *  Dhuhr always comes before Asr and Maghrib before Isha, because within one missed day that order is required. */
export function nextUp(q) {
  const l = left(q);
  const open = P.filter((k) => l[k] > 0);
  if (!open.length) return null;
  const min = Math.min(...open.map((k) => q.done[k]));
  return open.find((k) => q.done[k] === min);
}
export function nextN(q, n) {
  const c = { owed: q.owed, done: { ...q.done } }; const out = [];
  for (let x = 0; x < n; x++) { const k = nextUp(c); if (!k) break; out.push(k); c.done[k]++; }
  return out;
}
/** Snowball order: smallest pile first, but never Asr before Dhuhr or Isha before Maghrib. */
export function pileOrder(q) {
  const l = left(q); const todo = P.filter((k) => l[k] > 0); const out = [];
  const before = { a: 'd', i: 'm' };
  while (todo.length) {
    const ok = todo.filter((k) => !before[k] || !todo.includes(before[k]));
    ok.sort((x, y) => l[x] - l[y] || P.indexOf(x) - P.indexOf(y));
    out.push(ok[0]); todo.splice(todo.indexOf(ok[0]), 1);
  }
  return out;
}

export const PLANS = {
  double: { name: 'Double Day', line: 'Pray each prayer twice: today’s, then one you missed.', main: 1, tag: 'Easiest to remember',
    steps: ['Pray today’s Fajr, then pray one missed Fajr right after it.', 'Do the same with Dhuhr, Asr, Maghrib and Isha.', 'Each day pays back one full day you missed.'],
    fit: ['You already pray your five most days', 'You want one rule and no planning'], opts: {} },
  slow: { name: 'Slow and Steady', line: 'Start with one a day. It grows when you’re ready and eases when you’re not.', main: 1, tag: 'Gentlest start',
    steps: ['Week one is a single make-up prayer a day.', 'Meet it on five days of a week and the next week adds one.', 'Have a hard week and it drops by one. What you’ve prayed always stays counted.', 'It can climb as far as three missed days every day.'],
    fit: ['You’re just coming back to prayer', 'Big plans have put you off before'], opts: { level: 1 } },
  snowball: { name: 'Snowball', line: 'Finish your smallest pile first, then roll into the next.', main: 1, tag: 'Fastest wins',
    steps: ['Your count is split into five piles, one for each prayer.', 'All your make-up prayers go to one pile until it’s empty.', 'Each pile has ten milestones, so there’s always one close by.', 'Dhuhr is cleared before Asr and Maghrib before Isha, because of the order within a day.'],
    fit: ['You like finishing things', 'One big total feels too far away'], opts: { pace: 5 } },
  road: { name: 'Road to Karbala', line: 'Your count spread along the 1,452 poles from Najaf to Karbala.', tag: 'A journey to follow',
    steps: ['Your whole count is laid out over the road of the Arbaeen walk.', 'Every prayer moves you forward, pole by pole.', 'You see where you are on the road and the next hundredth pole.'],
    fit: ['You want to feel you’re going somewhere', 'The Arbaeen walk means something to you'], opts: { pace: 5 } },
  sitting: { name: 'One Sitting', line: 'One quiet time a day, one full missed day.', tag: 'For busy days',
    steps: ['Pick the time that’s calmest for you.', 'Pray five in a row, Fajr to Isha: one complete missed day.', 'Then you’re done until tomorrow.'],
    fit: ['Your work makes extra prayers hard in the day', 'You focus better in one block'], opts: { sets: 1, when: 'After Isha' } },
  weekend: { name: 'Weekend Builder', line: 'One a day in the week, more on the days you’re free.', tag: 'Fits a work week',
    steps: ['On ordinary days you make up one prayer, just to keep going.', 'On your free days you make up several missed days.', 'You choose which days are free and how much they carry.'],
    fit: ['You have free days with real time in them', 'Weekdays are already full'], opts: { days: [6, 0], sets: 3 } },
  week: { name: 'Open Week', line: 'A number for the week. Pray them whenever you like.', tag: 'Most flexible',
    steps: ['Set how many you want to make up in a week.', 'Do them all in one day or spread them out.', 'A fresh week starts every Monday.'],
    fit: ['No two of your days look the same', 'Daily targets make you feel behind'], opts: { quota: 35 } },
  date: { name: 'Finish Date', line: 'Choose the day you want to be done. The app works out the rest.', tag: 'For a deadline you choose',
    steps: ['Pick a date: next Ramadan, a birthday, before Hajj.', 'The app divides what’s left over the days you have.', 'If you get ahead or fall behind, the daily number adjusts by itself.'],
    fit: ['You’re getting ready for something', 'You like working to a date'], opts: { by: '' } },
};
export const ORDER = ['double', 'slow', 'snowball', 'road', 'sitting', 'weekend', 'week', 'date'];
export const DAILY = ['double', 'slow', 'snowball', 'road', 'sitting'];

const monday = (s) => addDays(s, -((parse(s).getDay() + 6) % 7));
export const weekStart = monday;

/** What the plan asks for on `day`. `doneBefore` is what was already logged that day, added back so the target doesn't shrink as you go. */
export function target(plan, q, day, doneToday = 0) {
  const rem = remaining(q) + doneToday;
  const o = plan.opts || {};
  const cap = (n) => Math.min(n, rem);
  switch (plan.id) {
    case 'double': { const l = left(q); const open = P.filter((k) => l[k] > 0).length; return cap(Math.max(open, Math.min(5, open + doneToday))); }
    case 'slow': return cap(o.level || 1);
    case 'snowball': case 'road': return cap(o.pace || 5);
    case 'sitting': return cap(5 * (o.sets || 1));
    case 'weekend': return cap((o.days || []).includes(parse(day).getDay()) ? 5 * (o.sets || 1) : 1);
    case 'week': return cap(o.quota || 35);
    case 'date': return cap(Math.ceil(rem / Math.max(1, diffDays(day, o.by) + 1)));
    default: return 0;
  }
}

/** How many days until everything is made up, if the plan is kept. */
export function finishDays(plan, q, from) {
  const l = left(q), rem = sum(l), o = plan.opts || {};
  if (!rem) return 0;
  switch (plan.id) {
    case 'double': return Math.max(...P.map((k) => l[k]));
    case 'sitting': return Math.ceil(rem / (5 * (o.sets || 1)));
    case 'snowball': case 'road': return Math.ceil(rem / (o.pace || 5));
    case 'slow': { let r = rem, lv = o.level || 1, d = 0; while (r > 0 && d < 40000) { for (let k = 0; k < 7 && r > 0; k++) { r -= lv; d++; } lv = Math.min(CAP, lv + 1); } return d; }
    case 'weekend': { let r = rem, d = 0; const perWeek = (o.days || []).length * 5 * (o.sets || 1) + (7 - (o.days || []).length);
      const w = Math.max(0, Math.floor(r / perWeek) - 1); r -= w * perWeek; d = w * 7;
      while (r > 0) { r -= (o.days || []).includes(parse(addDays(from, d)).getDay()) ? 5 * (o.sets || 1) : 1; d++; } return d; }
    case 'week': return Math.ceil((rem / (o.quota || 35)) * 7);
    case 'date': return Math.max(1, diffDays(from, o.by) + 1);
    default: return 0;
  }
}

/** Slow and Steady reviews each finished seven days and moves one step at most. Returns the new plan and what changed. */
export function reviewSlow(plan, dayTotals, now) {
  if (plan.id !== 'slow') return { plan, notes: [] };
  let lv = plan.opts.level || 1, from = plan.reviewed || plan.since; const notes = [];
  while (diffDays(from, now) >= 7) {
    let hit = 0; for (let k = 0; k < 7; k++) if ((dayTotals[addDays(from, k)] || 0) >= lv) hit++;
    const was = lv;
    if (hit >= 5) lv = Math.min(CAP, lv + 1); else if (hit <= 2) lv = Math.max(1, lv - 1);
    from = addDays(from, 7); notes.push({ hit, was, now: lv });
  }
  return { plan: { ...plan, opts: { ...plan.opts, level: lv }, reviewed: from }, notes };
}

/** The "I'm not sure" estimate. Every line that makes up the answer is returned so the person can check it. */
export function estimate({ gender, obliged, started, missed, menses = 0, less = 0 }) {
  const days = Math.max(0, diffDays(obliged, started));
  const off = gender === 'f' ? Math.round((days / 29.53) * menses) : 0;
  const net = Math.max(0, days - off - less);
  const owed = Object.fromEntries(P.map((k) => [k, Math.floor(net * missed[k])]));
  return { days, off, less: Math.min(less, Math.max(0, days - off)), net, owed, total: sum(owed) };
}
