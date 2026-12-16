/* Geometry, constructed rather than traced. The twelve-fold rosette is the app's mark, and it is also its progress
 * picture: forty-eight tiles that fill as the count goes down. */
const pt = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`; };
const cells = (() => {
  const out = [];
  const R = [26, 41, 62, 82, 97];
  for (let i = 0; i < 12; i++) out.push([pt(0, 0), pt(R[0], i * 30 - 15), pt(R[1], i * 30), pt(R[0], i * 30 + 15)]);
  for (let i = 0; i < 12; i++) out.push([pt(R[0], i * 30 + 15), pt(R[1], i * 30), pt(R[2], i * 30 + 15), pt(R[1], i * 30 + 30)]);
  for (let i = 0; i < 12; i++) out.push([pt(R[1], i * 30), pt(R[2], i * 30 - 15), pt(R[3], i * 30), pt(R[2], i * 30 + 15)]);
  for (let i = 0; i < 12; i++) out.push([pt(R[2], i * 30 + 15), pt(R[3], i * 30), pt(R[4], i * 30 + 15), pt(R[3], i * 30 + 30)]);
  return out.map((c) => `M${c.join('L')}Z`);
})();
/** frac 0..1. Tiles fill from the heart outwards; the tile in progress is half-lit by how far it has got. */
export function rosette(frac = 0, { size = 200, label = '' } = {}) {
  const f = Math.max(0, Math.min(1, frac)) * 48;
  return `<svg class="rosette" viewBox="0 0 200 200" width="${size}" height="${size}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${cells.map((d, k) => {
    const on = Math.max(0, Math.min(1, f - k));
    return `<path d="${d}" class="${on > 0 ? `on r${Math.floor(k / 12)}` : ''}" ${on > 0 && on < 1 ? `style="fill-opacity:${(0.25 + on * 0.6).toFixed(2)}"` : ''}/>`;
  }).join('')}<circle cx="100" cy="100" r="97" class="rim"/></svg>`;
}
/** Quiet line pattern for the coloured header. */
export function lattice() {
  return `<svg class="lattice" viewBox="0 0 200 200" aria-hidden="true">${cells.map((d) => `<path d="${d}"/>`).join('')}<circle cx="100" cy="100" r="97"/></svg>`;
}
export const ARCH = 'M2 72V30C2 15 14 8 27 1 40 8 52 15 52 30V72Z';
