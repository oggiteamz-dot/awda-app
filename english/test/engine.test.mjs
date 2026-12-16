import assert from 'node:assert/strict';
import test from 'node:test';
import * as D from '../src/core/dates.js';
import * as E from '../src/core/plans.js';
const Q = (f, d, a, m, i, dn = {}) => ({ owed: { f, d, a, m, i }, done: { f: 0, d: 0, a: 0, m: 0, i: 0, ...dn } });

test('hijri: agrees with the platform calendar within a day, 1950-2050', () => {
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-civil', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
  for (let s = '1950-01-01'; s < '2050-01-01'; s = D.addDays(s, 13)) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(s + 'T00:00:00Z')).map((x) => [x.type, parseInt(x.value)]));
    const h = D.toHijri(s); assert.deepEqual([h.y, h.m, h.d], [p.year, p.month, p.day], s);
    assert.equal(D.fromHijri(h.y, h.m, h.d), s);
  }
});
test('dates survive clock changes', () => { assert.equal(D.diffDays('2026-03-01', '2026-11-30'), 274); assert.equal(D.addDays('2026-03-28', 1), '2026-03-29'); assert.equal(D.addDays('2026-10-24', 3), '2026-10-27'); });
test('double day: one missed day per day', () => {
  const q = Q(730, 730, 730, 730, 730), p = { id: 'double', opts: {} };
  assert.equal(E.target(p, q, '2026-12-16'), 5); assert.equal(E.finishDays(p, q, '2026-12-16'), 730);
  assert.equal(E.target(p, Q(10, 0, 0, 0, 0), '2026-12-16'), 1);
});
test('target never asks for more than is left', () => {
  for (const id of E.ORDER) { const p = { id, opts: { ...E.PLANS[id].opts, by: '2026-12-20' } }; assert.ok(E.target(p, Q(1, 1, 0, 0, 0), '2026-12-19') <= 2, id); assert.equal(E.target(p, Q(0, 0, 0, 0, 0), '2026-12-19'), 0, id); }
});
test('every plan really finishes on the day it promises', () => {
  const start = '2026-12-16';
  for (const id of E.ORDER.filter((x) => x !== 'slow')) {
    const q = Q(120, 120, 100, 90, 130), plan = { id, opts: { ...E.PLANS[id].opts, by: '2027-04-01' } };
    const promised = E.finishDays(plan, q, start); let d = 0;
    if (id === 'week') { assert.equal(promised, Math.ceil(560 / 35 * 7)); continue; }
    while (E.remaining(q) > 0 && d < 5000) {
      const n = E.target(plan, q, D.addDays(start, d));
      if (id === 'double') { const l = E.left(q); E.P.forEach((k) => { if (l[k]) q.done[k]++; }); } else E.nextN(q, n).forEach((k) => q.done[k]++);
      d++;
    }
    assert.equal(d, promised, id);
  }
});
test('slow and steady: finish promise matches living it perfectly', () => {
  const q = Q(100, 100, 100, 100, 100); let plan = { id: 'slow', opts: { level: 1 }, since: '2026-12-16' }; const promised = E.finishDays(plan, q, '2026-12-16'); const tot = {}; let d = 0;
  while (E.remaining(q) > 0) { const day = D.addDays('2026-12-16', d); plan = E.reviewSlow(plan, tot, day).plan; const n = E.target(plan, q, day); E.nextN(q, n).forEach((k) => q.done[k]++); tot[day] = n; d++; }
  assert.equal(d, promised);
});
test('slow and steady: up after a good week, down after a hard one, holds in between, floor 1, cap 15', () => {
  const mk = (arr) => Object.fromEntries(arr.map((n, k) => [D.addDays('2026-01-01', k), n]));
  const r = (lv, arr, now) => E.reviewSlow({ id: 'slow', opts: { level: lv }, since: '2026-01-01' }, mk(arr), now).plan.opts.level;
  assert.equal(r(2, [2, 2, 2, 2, 2, 0, 0], '2026-01-08'), 3); assert.equal(r(2, [2, 2, 2, 0, 0, 0, 0], '2026-01-08'), 2);
  assert.equal(r(3, [3, 0, 0, 0, 0, 0, 0], '2026-01-08'), 2); assert.equal(r(1, [], '2026-03-01'), 1); assert.equal(r(15, [15, 15, 15, 15, 15, 15, 15], '2026-01-08'), 15);
  assert.equal(r(2, [2, 2, 2, 2, 2, 2], '2026-01-07'), 2);
});
test('order inside a day: Dhuhr before Asr, Maghrib before Isha', () => {
  assert.deepEqual(E.pileOrder(Q(500, 300, 10, 400, 20)), ['d', 'a', 'm', 'i', 'f']);
  assert.deepEqual(E.pileOrder(Q(5, 5, 5, 5, 5)), ['f', 'd', 'a', 'm', 'i']);
  assert.deepEqual(E.nextN(Q(2, 2, 2, 2, 2), 7), ['f', 'd', 'a', 'm', 'i', 'f', 'd']);
});
test('estimate adds up', () => {
  const r = E.estimate({ gender: 'm', obliged: '2015-01-01', started: '2020-01-01', missed: { f: 1, d: .5, a: .5, m: 0, i: 1 } });
  assert.equal(r.days, 1826); assert.deepEqual(r.owed, { f: 1826, d: 913, a: 913, m: 0, i: 1826 });
  const w = E.estimate({ gender: 'f', obliged: '2015-01-01', started: '2016-01-01', missed: { f: 1, d: 1, a: 1, m: 1, i: 1 }, menses: 6, less: 10 });
  assert.equal(w.off, 74); assert.equal(w.net, 365 - 74 - 10); assert.equal(w.total, 5 * 281);
  assert.equal(E.estimate({ gender: 'm', obliged: '2026-01-01', started: '2020-01-01', missed: { f: 1, d: 1, a: 1, m: 1, i: 1 } }).total, 0);
});
