import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const pt = (r, g, c = 100) => { const a = ((g - 90) * Math.PI) / 180; return `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`; };
const R = [26, 41, 62, 82, 97], cells = [[], [], [], []];
for (let i = 0; i < 12; i++) { const g = i * 30; cells[0].push([pt(0, 0), pt(R[0], g - 15), pt(R[1], g), pt(R[0], g + 15)]); cells[1].push([pt(R[0], g + 15), pt(R[1], g), pt(R[2], g + 15), pt(R[1], g + 30)]); cells[2].push([pt(R[1], g), pt(R[2], g - 15), pt(R[3], g), pt(R[2], g + 15)]); cells[3].push([pt(R[2], g + 15), pt(R[3], g), pt(R[4], g + 15), pt(R[3], g + 30)]); }
const fill = ['#D9B45F', '#FFFFFF', '#9BD8BE', '#2F8F6C'];
const art = (s) => `<g transform="translate(${100 - 100 * s} ${100 - 100 * s}) scale(${s})">${cells.map((r, k) => r.map((c) => `<path d="M${c.join('L')}Z" fill="${fill[k]}" stroke="#0B6144" stroke-width="2.6" stroke-linejoin="round"/>`).join('')).join('')}</g>`;
const svg = (s, rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" rx="${rx}" fill="#0B6144"/>${art(s)}</svg>`;
fs.mkdirSync('public/icons', { recursive: true }); fs.writeFileSync('public/icons/favicon.svg', svg(0.92, 40));
const b = await chromium.launch(), p = await b.newPage();
for (const [n, z, s] of [['icon-192', 192, 0.8], ['icon-512', 512, 0.8], ['maskable-512', 512, 0.66], ['apple-touch-icon', 180, 0.8]]) { await p.setViewportSize({ width: z, height: z }); await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw}</style>${svg(s, 0)}`); await p.screenshot({ path: `public/icons/${n}.png` }); }
await b.close();
fs.writeFileSync('public/manifest.webmanifest', JSON.stringify({ id: '/', name: 'Awda', short_name: 'Awda', description: 'Prayer, qada, fasting and the Islamic will', lang: 'en', dir: 'ltr', start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait', background_color: '#F1F6F3', theme_color: '#0B6144', categories: ['lifestyle'],
  icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  shortcuts: [{ name: 'Prayer', url: '/#/prayer' }, { name: 'Fasting', url: '/#/fasting' }, { name: 'My will', url: '/#/will' }] }, null, 1));
