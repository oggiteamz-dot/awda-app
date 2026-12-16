/* The short animation for each plan. Every scene is a pure picture of a moment t (0..1), so the still on the card
 * and the moving version are the same drawing, and it plays with no video file and no connection. */
import { PN, P } from './plans.js';
import { reduced, ic, $ } from './ui.js';
const G = 'var(--acc)', O = 'var(--gold)', L = 'var(--line)', C = 'var(--card)', I = 'var(--ink)', S = 'var(--soft)';
const cl = (x) => Math.max(0, Math.min(1, x)), seg = (t, a, b) => cl((t - a) / (b - a)), ease = (x) => 1 - (1 - x) ** 3;
const mix = (a, b, x) => a + (b - a) * x;
const txt = (x, y, s, { size = 12, fill = S, w = 500, a = 'middle' } = {}) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${w}" text-anchor="${a}">${s}</text>`;
const arch = (x, y, w, h, fill, f = 1, stroke = L) => { const p = `M${x} ${y + h}V${y + h * .42}C${x} ${y + h * .2} ${x + w * .24} ${y + h * .1} ${x + w / 2} ${y}C${x + w * .76} ${y + h * .1} ${x + w} ${y + h * .2} ${x + w} ${y + h * .42}V${y + h}Z`;
  return `<path d="${p}" fill="${C}" stroke="${stroke}" stroke-width="1.5"/>${f > 0 ? `<path d="${p}" fill="${fill}" opacity="${f}"/>` : ''}`; };
const tick = (x, y, s = 1, c = '#fff') => `<path d="M${x - 5 * s} ${y}l${3.6 * s} ${3.6 * s} ${6.6 * s} ${-7.4 * s}" fill="none" stroke="${c}" stroke-width="${2.2 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
const names = P.map((k) => PN[k]);

const D = {
  double(t) {
    let o = '';
    names.forEach((n, k) => { const a = ease(seg(t, .04 + k * .15, .1 + k * .15)), b = ease(seg(t, .11 + k * .15, .17 + k * .15)), x = 22 + k * 57;
      o += arch(x, 26, 46, 56, G, a) + (a > .6 ? tick(x + 23, 60) : '') + txt(x + 23, 99, n, { fill: a > .5 ? I : S });
      o += `<g transform="translate(0 ${mix(-16, 0, b)})" opacity="${b}">${arch(x, 108, 46, 50, O, 1, O)}${tick(x + 23, 139)}</g>`;
      if (b === 0) o += arch(x, 108, 46, 50, O, 0); });
    return o;
  },
  slow(t) {
    const w = [1, 2, 3, 4, 3, 4, 5, 6]; let o = `<path d="M18 152H302" stroke="${L}" stroke-width="2"/>`;
    w.forEach((n, k) => { const a = ease(seg(t, .03 + k * .115, .13 + k * .115)), x = 24 + k * 35, hard = k === 4;
      for (let j = 0; j < n; j++) { const s = cl(a * n - j); o += `<rect x="${x}" y="${134 - j * 19 + (1 - s) * 8}" width="27" height="15" rx="4.5" fill="${hard ? O : G}" opacity="${s * (hard ? 1 : .62 + j * .07)}"/>`; }
      o += txt(x + 13.5, 169, k + 1, { size: 12, fill: a > .5 ? I : S }); });
    return o + txt(18, 22, 'Prayers a day, week by week', { a: 'start' });
  },
  snowball(t) {
    const h = [34, 52, 64, 84, 96]; let o = ''; const T = [[.1, .32], [.4, .62], [.7, .95]]; let grow = 0;
    h.forEach((v, k) => { const x = 22 + k * 57; const d = T[k] ? ease(seg(t, ...T[k])) : 0, now = T[k] && t >= T[k][0] - .06 && d < 1; grow += T[k] ? d : 0;
      o += `<rect x="${x}" y="${138 - v}" width="46" height="${v}" rx="9" fill="${C}" stroke="${now ? O : L}" stroke-width="${now ? 2.4 : 1.4}"/><rect x="${x}" y="${138 - v * (1 - d)}" width="46" height="${v * (1 - d)}" rx="9" fill="${G}" opacity=".85"/>`;
      if (d > .97) o += `<circle cx="${x + 23}" cy="${138 - v / 2}" r="13" fill="${O}"/>${tick(x + 23, 138 - v / 2)}`;
      o += txt(x + 23, 158, ['Fajr', 'Maghrib', 'Isha', 'Dhuhr', 'Asr'][k], { fill: d > .97 ? I : S }); });
    const bx = mix(45, 216, cl(grow / 3)), r = 9 + grow * 4.5; const floor = [104, 86, 74, 54, 42]; const i = cl(grow / 3) * 3, a = Math.floor(i), y = mix(floor[a], floor[Math.min(4, a + 1)], i - a);
    return o + `<g transform="translate(${bx} ${y - r - 4}) rotate(${grow * 190})"><circle r="${r}" fill="#fff" stroke="${G}" stroke-width="2"/><path d="M${-r * .5} 0A${r * .5} ${r * .5} 0 0 1 0 ${-r * .5}" fill="none" stroke="${G}" stroke-width="1.8" stroke-linecap="round"/></g>`;
  },
  road(t) {
    const e = cl((t - .05) / .85), pt = (u) => { const x = 26 + u * 268, y = 118 - u * 44 + Math.sin(u * Math.PI * 2.2) * 20; return [x, y]; };
    const line = (to) => Array.from({ length: 61 }, (_, k) => pt((k / 60) * to)).map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    let o = `<path d="${line(1)}" fill="none" stroke="${C}" stroke-width="20" stroke-linecap="round"/><path d="${line(1)}" fill="none" stroke="${L}" stroke-width="2" stroke-dasharray="5 7"/><path d="${line(Math.max(.001, e))}" fill="none" stroke="${G}" stroke-width="6" stroke-linecap="round"/>`;
    for (let k = 0; k <= 10; k++) { const [x, y] = pt(k / 10), p = e >= k / 10 - .001; o += `<path d="M${x} ${y - 13}v-25" stroke="${p ? O : S}" stroke-width="2.6" stroke-linecap="round" opacity="${p ? 1 : .4}"/><circle cx="${x}" cy="${y - 41}" r="3.6" fill="${p ? O : C}" stroke="${p ? O : S}" stroke-width="1.4" opacity="${p ? 1 : .5}"/>`; }
    const [x, y] = pt(e);
    return o + `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="${G}" stroke-width="4"/>` + txt(24, 164, 'Najaf', { a: 'start', fill: I, size: 13, w: 600 }) + txt(296, 164, 'Karbala', { a: 'end', fill: I, size: 13, w: 600 }) + txt(160, 165, `Pole ${Math.round(e * 1452).toLocaleString('en-US')}`, { size: 14, fill: G, w: 600 });
  },
  sitting(t) {
    const h = seg(t, 0, .3); let o = `<rect x="22" y="146" width="276" height="9" rx="5" fill="${C}"/><rect x="22" y="146" width="${276 * mix(0, .8, h)}" height="9" rx="5" fill="${L}"/>` + txt(22, 172, 'Morning', { a: 'start' }) + txt(298, 172, 'Night', { a: 'end' });
    const x0 = 22 + 276 * .8; o += `<rect x="${x0}" y="146" width="${30 * seg(t, .34, .8)}" height="9" rx="4" fill="${O}"/>`;
    names.forEach((n, k) => { const a = ease(seg(t, .34 + k * .09, .42 + k * .09)), x = 32 + k * 53; o += arch(x, 42, 44, 62, O, a) + (a > .6 ? tick(x + 22, 78) : '') + txt(x + 22, 122, n, { fill: a > .5 ? I : S }); });
    return o + (t > .84 ? txt(160, 26, 'One missed day, complete', { fill: I, size: 14, w: 600 }) : txt(160, 26, 'After Isha', { size: 14 }));
  },
  weekend(t) {
    const d = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; let o = '';
    d.forEach((n, k) => { const big = k > 4, x = 20 + k * 41, a = ease(seg(t, .04 + (k < 5 ? k * .08 : .46 + (k - 5) * .22), (k < 5 ? .12 + k * .08 : .66 + (k - 5) * .22))), c = big ? 15 : 1;
      for (let j = 0; j < c; j++) { const s = cl(a * c - j); o += `<rect x="${x + (big ? (j % 3) * 11.5 : 0)}" y="${130 - (big ? Math.floor(j / 3) * 20 : 0)}" width="${big ? 9.500 : 33}" height="16" rx="3.500" fill="${big ? O : G}" opacity="${s}"/>`; }
      o += txt(x + 16.5, 166, n, { fill: a > .5 ? I : S }); });
    return `<path d="M16 150H304" stroke="${L}" stroke-width="2"/>` + o + txt(16, 24, 'Prayers made up each day', { a: 'start' });
  },
  week(t) {
    const n = [4, 0, 9, 2, 0, 12, 8], d = ['M', 'T', 'W', 'T', 'F', 'S', 'S']; let o = '', tot = 0;
    n.forEach((v, k) => { const a = ease(seg(t, .05 + k * .12, .14 + k * .12)); tot += v * a; const x = 150 + k * 22.5; o += `<rect x="${x}" y="${132 - v * 7 * a}" width="15" height="${Math.max(3, v * 7 * a)}" rx="4" fill="${v ? G : L}"/>` + txt(x + 7.5, 152, d[k]); });
    const c = 2 * Math.PI * 46, f = tot / 35;
    return `<circle cx="78" cy="88" r="46" fill="none" stroke="${C}" stroke-width="13"/><circle cx="78" cy="88" r="46" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 78 88)" opacity="${f > .01 ? 1 : 0}"/>` + txt(78, 93, Math.round(tot), { size: 27, fill: I, w: 600 }) + txt(78, 109, 'of 35', { size: 12 }) + o;
  },
  date(t) {
    const e = ease(seg(t, .1, .85)), x = mix(34, 262, e), y = mix(42, 138, e);
    return `<path d="M30 30V142H296" fill="none" stroke="${L}" stroke-width="2"/><path d="M34 42L262 138" stroke="${L}" stroke-width="3" stroke-dasharray="4 7" stroke-linecap="round"/><path d="M34 142V42L${x} ${y}V142Z" fill="${G}" opacity=".13"/><path d="M34 42L${x} ${y}" stroke="${G}" stroke-width="5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="${G}" stroke-width="4"/>
    <path d="M262 138V66" stroke="${O}" stroke-width="3" stroke-linecap="round"/><path d="M262 66h30l-7 10 7 10h-30Z" fill="${O}"/>` + txt(34, 164, 'Today', { a: 'start', fill: I, w: 600 }) + txt(266, 164, 'Your date', { fill: I, w: 600 }) + txt(44, 26, 'Prayers left', { a: 'start' });
  },
};
export const CAPS = {
  double: [['You pray today’s prayer.', 0], ['Then one more of the same, for a day you missed.', .12], ['By tonight, one full missed day is paid back.', .76]],
  slow: [['Week one is one prayer a day.', 0], ['Each good week adds one.', .18], ['After a hard week it steps down with you.', .49], ['Then you climb again.', .63]],
  snowball: [['Five piles, one for each prayer.', 0], ['Empty the smallest first.', .1], ['Then roll into the next one.', .38], ['Every pile you finish makes the next feel possible.', .68]],
  road: [['Your count, laid along the road from Najaf.', 0], ['Every prayer moves you on.', .2], ['1,452 poles, and you always know where you are.', .68]],
  sitting: [['Wait for your calmest time of day.', 0], ['Pray five in a row.', .32], ['Then you’re done until tomorrow.', .82]],
  weekend: [['On ordinary days, just one.', 0], ['On your free days, several days’ worth.', .46], ['The week carries itself.', .9]],
  week: [['One number for the whole week.', 0], ['A little here, nothing there.', .2], ['What counts is where the week ends.', .74]],
  date: [['Choose the day you want to finish.', 0], ['The app splits what’s left over the days you have.', .25], ['Ahead or behind, the number adjusts.', .7]],
};
const POSTER = { double: .52, slow: 1, snowball: .5, road: .62, sitting: .62, weekend: 1, week: 1, date: .6 };
export const still = (id, t = POSTER[id]) => `<span class="stage"><svg viewBox="0 0 320 182" aria-hidden="true">${D[id](t)}</svg></span>`;

/** The player: draws the scene, its captions and its progress, and plays through once. */
export function player(root, id, secs = 11) {
  const caps = CAPS[id];
  root.innerHTML = `<div class="stage"><svg viewBox="0 0 320 182" role="img" aria-label="${caps.map((c) => c[0]).join(' ')}"></svg></div><p class="capt" aria-live="off"></p><div class="between" style="padding:0 6px 0 0"><div class="prog grow">${caps.map(() => '<i><b></b></i>').join('')}</div><button class="ib flat" aria-label="Play again">${ic('replay')}</button></div>`;
  const svg = $('svg', root), cap = $('.capt', root), bars = [...root.querySelectorAll('.prog b')]; let raf, t0, last = -1;
  const draw = (t) => {
    svg.innerHTML = D[id](t); let k = 0; caps.forEach((c, n) => { if (t >= c[1]) k = n; const end = caps[n + 1]?.[1] ?? 1; bars[n].style.width = `${seg(t, c[1], end) * 100}%`; });
    if (k !== last) { cap.textContent = caps[k][0]; last = k; }
  };
  const tickF = (now) => { if (!root.isConnected) return; t0 ??= now; const t = (now - t0) / (secs * 1000); draw(cl(t)); if (t < 1) raf = requestAnimationFrame(tickF); };
  const play = () => { cancelAnimationFrame(raf); t0 = null; last = -1; raf = requestAnimationFrame(tickF); };
  $('button.ib', root).onclick = play;
  if (reduced()) { draw(1); cap.textContent = caps.map((c) => c[0]).join(' '); } else play();
}
export { D as scenes };
