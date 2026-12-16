/* Dates. Arithmetic Hijri calendar, with the person's own +1/-1 day sighting correction. */
const EPOCH = 1948439.5;
const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 864e5);
const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; };

const g2jd = (s) => Date.UTC(...ymd(s)) / 864e5 + 2440587.5;
const jd2iso = (jd) => new Date((jd - 2440587.5) * 864e5).toISOString().slice(0, 10);
const h2jd = (y, m, d) => d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + EPOCH - 1;

export const HM = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Thani',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'];
const GM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function toHijri(s, off = 0) {
  const jd = g2jd(s) + off;
  const days = Math.floor(jd - EPOCH) + 1;
  let y = Math.floor((30 * days + 10646) / 10631);
  while (h2jd(y, 1, 1) > jd) y--;
  while (h2jd(y + 1, 1, 1) <= jd) y++;
  let m = 12;
  while (m > 1 && h2jd(y, m, 1) > jd) m--;
  return { y, m, d: Math.floor(jd - h2jd(y, m, 1)) + 1 };
}
export const fromHijri = (y, m, d, off = 0) => jd2iso(h2jd(y, m, d) - off);
export const fmtH = (s, off = 0) => { const h = toHijri(s, off); return `${h.d} ${HM[h.m - 1]} ${h.y}`; };
export const fmtG = (s, short) => { const [y, m, d] = ymd(s); return `${d} ${short ? GM[m].slice(0, 3) : GM[m]} ${y}`; };
export const fmtMY = (s) => { const [y, m] = ymd(s); return `${GM[m]} ${y}`; };
export const monthName = (m) => GM[m];
export const weekday = (s) => WD[parse(s).getDay()];

/** "3 years 2 months" from a number of days. */
export function span(days) {
  if (days <= 0) return 'done';
  if (days < 31) return `${days} ${days === 1 ? 'day' : 'days'}`;
  let mo = Math.round(days / 30.44);
  if (mo < 24 && mo < 12) return `${mo} ${mo === 1 ? 'month' : 'months'}`;
  const y = Math.floor(mo / 12); mo %= 12;
  return `${y} ${y === 1 ? 'year' : 'years'}${mo ? ` ${mo} ${mo === 1 ? 'month' : 'months'}` : ''}`;
}
/** Short form for tight places: "5 yr 4 mo". */
export const spanS = (n) => span(n).replace(/ years?/, ' yr').replace(/ months?/, ' mo');
/** Soft notes for days a make-up fast does not belong on. */
export function fastNote(s, off = 0) {
  const h = toHijri(s, off);
  if (h.m === 10 && h.d === 1) return 'This looks like Eid al-Fitr. Fasting is not allowed on Eid.';
  if (h.m === 12 && h.d === 10) return 'This looks like Eid al-Adha. Fasting is not allowed on Eid.';
  if (h.m === 9) return 'This day is in Ramadan, so it counts as Ramadan itself, not as a make-up fast.';
  return '';
}
