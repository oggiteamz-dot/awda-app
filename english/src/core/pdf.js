/* The will as a real PDF: selectable text, numbered articles, signature lines, page numbers.
 * Anything written in Arabic is drawn by the phone's own text engine, so letters join and read the right way. */
import { jsPDF } from 'jspdf';
import { S } from './store.js';
import { SEC, V181, BISM } from './will-text.js';
import { fmtG, fmtH, today } from './dates.js';
import * as M from './media.js';

const W = 210, H = 297, MX = 24, TOP = 26, BOT = 24, CW = W - 2 * MX, PT = 0.352778;
const ttf = async (u) => { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const latin = (s) => /^[\n\r\t -ɏ‐-…€′″]*$/.test(s);
const clean = (s) => String(s ?? '').replace(/\r/g, '').replace(/ /g, ' ').trim();

export async function willPDF() {
  const a = S.will.a, upd = S.will.updated || today(), name = clean(a.name || S.name);
  const [r, b, d] = await Promise.all(['/fonts/Plex-400.ttf', '/fonts/Plex-600.ttf', '/fonts/ElMessiri-600.ttf'].map(ttf));
  await Promise.all([document.fonts.load('40px AmiriQ', BISM), document.fonts.load('40px PlexAr', 'وصية')]).catch(() => {});
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
  for (const [f, n, s] of [[r, 'Plex', 'normal'], [b, 'Plex', 'bold'], [d, 'Mess', 'normal']]) { doc.addFileToVFS(`${n}${s}.ttf`, f); doc.addFont(`${n}${s}.ttf`, n, s); }
  let y = TOP; const ink = [34, 30, 21], soft = [92, 84, 67], line = [205, 195, 172];
  const color = (c) => doc.setTextColor(...c);
  const need = (h) => { if (y + h > H - BOT) { doc.addPage(); y = TOP; } };

  /** Text the PDF font can't hold (Arabic and other scripts) goes in as a sharp picture of itself, line by line. */
  const picture = (s, { size, w, font = 'PlexAr, Plex, sans-serif', weight = 400, align, lead = 1.75, c = ink }) => {
    const k = 12, px = size * PT * k, cv = document.createElement('canvas'), x = cv.getContext('2d'), F = `${weight} ${px}px ${font}`; x.font = F;
    const rtl = /[֐-ࣿﭐ-﻿]/.test((s.match(/\p{L}/u) || [''])[0]), lines = [];
    for (const para of s.split('\n')) { let cur = ''; for (const word of para.split(' ')) { const t = cur ? `${cur} ${word}` : word; if (x.measureText(t).width > w * k && cur) { lines.push(cur); cur = word; } else cur = t; } lines.push(cur); }
    const lh = size * PT * lead;
    for (const l of lines) {
      need(lh); cv.width = w * k; cv.height = Math.ceil(lh * k); x.font = F; x.direction = rtl ? 'rtl' : 'ltr'; x.textBaseline = 'alphabetic'; x.fillStyle = `rgb(${c.join()})`;
      const al = align || (rtl ? 'right' : 'left'); x.textAlign = al; x.fillText(l, al === 'center' ? cv.width / 2 : al === 'right' ? cv.width : 0, lh * k * 0.68);
      if (l.trim()) doc.addImage(cv.toDataURL('image/png'), 'PNG', (align === 'center' ? (W - w) / 2 : W - MX - w), y, w, lh, undefined, 'FAST'); y += lh;
    }
  };
  const text = (s, { size = 10.5, st = 'normal', f = 'Plex', c = ink, w = CW, lead = 1.5, align = 'left' } = {}) => {
    s = clean(s); if (!s) return;
    if (!latin(s)) return picture(s, { size: size + 1, w, weight: st === 'bold' ? 600 : 400, align: align === 'center' ? 'center' : undefined, c });
    doc.setFont(f, st); doc.setFontSize(size); color(c); const lh = size * PT * lead;
    for (const p of s.split('\n')) { if (!p.trim()) { y += lh * 0.55; continue; } for (const l of doc.splitTextToSize(p, w)) { need(lh); doc.text(l, align === 'center' ? W / 2 : W - MX - w, y + lh * 0.72, { align }); y += lh; } }
  };
  const rosette = (cx, cy, R) => { doc.setDrawColor(...line); doc.setLineWidth(0.18); const pt = (rr, g) => [cx + rr * R * Math.sin((g * Math.PI) / 180), cy - rr * R * Math.cos((g * Math.PI) / 180)]; const q = (...v) => v.forEach((p, i) => doc.line(...p, ...v[(i + 1) % v.length]));
    for (let i = 0; i < 12; i++) { const g = i * 30; q(pt(0.26, g - 15), pt(0.41, g), pt(0.26, g + 15)); q(pt(0.26, g + 15), pt(0.41, g), pt(0.62, g + 15), pt(0.41, g + 30)); q(pt(0.41, g), pt(0.62, g - 15), pt(0.82, g), pt(0.62, g + 15)); q(pt(0.62, g + 15), pt(0.82, g), pt(0.97, g + 15), pt(0.82, g + 30)); } doc.circle(cx, cy, R * 0.97); };

  /* opening */
  rosette(W / 2, 36, 13); y = 53;
  picture(BISM, { size: 19, w: CW, font: 'AmiriQ, serif', align: 'center', lead: 2.1 });
  text('The Islamic Will', { f: 'Mess', size: 27, align: 'center', lead: 1.35 });
  if (name) { text('of', { size: 10.5, c: soft, align: 'center' }); text(name, { f: 'Mess', size: 18, align: 'center', lead: 1.4 }); }
  y += 1; text(`${fmtH(upd, S.off)}  ·  ${fmtG(upd)}`, { size: 10, c: soft, align: 'center' }); y += 6;

  /* articles */
  const rowVal = (f) => f.sub.filter((s) => +a[s.k] > 0).map((s) => `${s.l}: ${a[s.k]}`).join('   ');
  const amount = (f) => { const u = { prayY: 'year', prayM: 'month', prayD: 'day', fastM: 'month', fastD: 'day' }; return f.sub.filter((s) => +a[s.k] > 0).map((s) => `${a[s.k]} ${u[s.k]}${+a[s.k] === 1 ? '' : 's'}`).join(', '); };
  let no = 0;
  for (const s of SEC) {
    const items = [];
    for (const f of s.f) {
      if (f.k === 'name' || f.t === 'photos') continue; let v = '';
      if (f.t === 'row') v = f.fill ? amount(f) : rowVal(f);
      else if (f.t === 'list') v = (a[f.k] || []).map((x) => [clean(x.a), clean(x.b)].filter(Boolean).join(': ')).filter(Boolean);
      else if (f.t === 'person') { const o = a[f.k] || {}; v = [clean(o.n), clean(o.p)].filter(Boolean).join(', '); } else v = clean(a[f.k]);
      if (v && v.length) items.push([f, v]);
    }
    if (!items.length) continue;
    no++; need(26); y += 5; doc.setDrawColor(...line); doc.setLineWidth(0.3); doc.line(MX, y, W - MX, y); y += 4;
    text(`${no}.  ${s.t}`, { f: 'Mess', size: 15, lead: 1.5 }); y += 1.5;
    for (const [f, v] of items) {
      if (f.k !== 'creed') { need(14); text(f.l, { st: 'bold', size: 10 }); }
      if (Array.isArray(v)) v.forEach((x, n) => text(v.length > 1 ? `${n + 1}.  ${x}` : x)); else text(v);
      y += 3;
    }
  }

  /* closing verse and signatures, kept together */
  const sig = [['The one making this will', name], ['First witness', a.w1?.n], ['Second witness', a.w2?.n], ...(a.ex1?.n ? [['Executor', a.ex1.n]] : [])];
  need(62 + sig.length * 22); y += 6; picture(V181.ar, { size: 15, w: CW - 10, font: 'AmiriQ, serif', align: 'center', lead: 2.2 }); text(V181.en, { size: 10, c: soft, align: 'center', w: 130 }); text(V181.ref, { size: 9, c: soft, align: 'center' });
  y += 8; text('Signatures', { f: 'Mess', size: 15 }); y += 2;
  for (const [l, n] of sig) {
    const y0 = y; text(l, { size: 9, c: soft, w: CW }); text(n || ' ', { st: 'bold', size: 10.5 }); if (!clean(n)) { doc.setDrawColor(...line); doc.line(MX, y0 + 12, MX + 62, y0 + 12); }
    doc.setDrawColor(...soft); doc.setLineWidth(0.25); doc.line(MX + 72, y0 + 12, MX + 122, y0 + 12); doc.line(MX + 130, y0 + 12, W - MX, y0 + 12); doc.setFont('Plex', 'normal'); doc.setFontSize(8.5); color(soft); doc.text('Signature', MX + 72, y0 + 16); doc.text('Date', MX + 130, y0 + 16); y = y0 + 22;
  }

  /* document photos, one to a page */
  let missing = 0;
  for (const p of S.will.photos) {
    const bl = await M.get(p.id).catch(() => null); if (!bl) { missing++; continue; }
    const u = await M.b64(bl), im = doc.getImageProperties(u), k = Math.min(CW / im.width, (H - TOP - BOT - 12) / im.height);
    doc.addPage(); y = TOP; text('Attached document', { size: 10, c: soft }); doc.addImage(u, 'JPEG', (W - im.width * k) / 2, y + 4, im.width * k, im.height * k);
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('Plex', 'normal'); doc.setFontSize(8.5); color(soft); doc.text(latin(name) && name ? `The will of ${name}` : 'The Islamic Will', MX, H - 12); doc.text(`Page ${i} of ${n}`, W - MX, H - 12, { align: 'right' }); }
  doc.setProperties({ title: name ? `The will of ${name}` : 'The Islamic Will', creator: 'Awda' });
  return { blob: doc.output('blob'), pages: n, missing };
}
export const pdfName = () => `Will${S.will.a.name ? ` - ${clean(S.will.a.name).replace(/[^\p{L}\p{N} ]/gu, '')}` : ''}.pdf`;
