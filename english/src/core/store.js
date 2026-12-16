/* Everything the person enters, kept on their own phone. One object, one key. */
import { today, addDays } from './dates.js';
import { P, reviewSlow } from './plans.js';
const KEY = 'awda.en.v1';
const blank = () => ({
  v: 1, name: '', off: 0, hide: false, days: {}, qada: null, qlog: {}, plan: null, planNote: null,
  fast: null, flog: {}, will: { a: {}, people: [], photos: [], msgs: [], created: '', updated: '' }, shares: [], seen: {}, backup: '',
});
export let S = blank();
export let storageOK = true;
try { const raw = localStorage.getItem(KEY); if (raw) S = { ...blank(), ...JSON.parse(raw) }; } catch { storageOK = false; }
S.will = { ...blank().will, ...S.will };

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; } catch { storageOK = false; dispatchEvent(new CustomEvent('awda:nosave')); }
}
export function replaceAll(o) { S = { ...blank(), ...o }; S.will = { ...blank().will, ...S.will }; save(); }
export function wipe() { S = blank(); try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ } }
// Another tab or the installed app saved something: take it, so neither overwrites the other.
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { S = { ...blank(), ...JSON.parse(e.newValue) }; dispatchEvent(new CustomEvent('awda:external')); } catch { /* keep ours */ } } });

/* daily five */
export const dayOf = (d) => S.days[d] || [0, 0, 0, 0, 0];
export function setPrayed(d, n, on) { const a = [...dayOf(d)]; a[n] = on ? 1 : 0; if (a.some(Boolean)) S.days[d] = a; else delete S.days[d]; save(); }

/* qada */
export const qOf = (d) => S.qlog[d] || {};
export const qTotal = (d) => P.reduce((n, k) => n + (qOf(d)[k] || 0), 0);
export function logQada(d, list, sign = 1) {
  const day = { ...qOf(d) }; let n = 0;
  for (const k of list) {
    if (sign > 0 && S.qada.done[k] >= S.qada.owed[k]) continue;
    if (sign < 0 && !(day[k] > 0)) continue;
    day[k] = (day[k] || 0) + sign; S.qada.done[k] += sign; n++;
  }
  P.forEach((k) => { if (!day[k]) delete day[k]; });
  if (Object.keys(day).length) S.qlog[d] = day; else delete S.qlog[d];
  save(); return n;
}
export function review() {
  if (!S.plan || S.plan.id !== 'slow' || !S.qada) return;
  const tot = {}; for (const d in S.qlog) tot[d] = qTotal(d);
  const r = reviewSlow(S.plan, tot, today());
  if (r.notes.length) { S.plan = r.plan; S.planNote = r.notes.at(-1); save(); }
}

/* fasting */
export const fastOwed = () => (S.fast ? S.fast.sets.reduce((n, s) => n + s.days, 0) : 0);
export const fastDone = () => (S.fast ? Math.min(fastOwed(), S.fast.before + Object.keys(S.flog).length) : 0);
export function setFast(d, on) { if (on) S.flog[d] = 1; else delete S.flog[d]; save(); }
export const lastDays = (n) => Array.from({ length: n }, (_, k) => addDays(today(), k - n + 1));
