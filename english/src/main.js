import { S } from './core/store.js';
import { $, ic, toast, closeSheet } from './core/ui.js';
import { home } from './screens/home.js';
import { prayer } from './screens/prayer.js';
import { count, notsure, resetNotsure } from './screens/count.js';
import { plans, plan } from './screens/plans.js';
import { fasting } from './screens/fasting.js';
import { will, section, messages } from './screens/will.js';
import { read, send } from './screens/send.js';
import { guide } from './screens/guide.js';
import { settings, about } from './screens/settings.js';

const root = $('#app');
const TITLES = { '': 'Awda', prayer: 'Prayer', fasting: 'Fasting', will: 'My will', plans: 'Plans', guide: 'At the time of dying', settings: 'Settings' };
$('#bar').innerHTML = `<nav aria-label="Main">${[['', 'home', 'Home'], ['prayer', 'prayer', 'Prayer'], ['fasting', 'fast', 'Fasting'], ['will', 'will', 'Will']].map(([h, i, t]) => `<a href="#/${h}" data-t="${h}">${ic(i)}${t}</a>`).join('')}</nav>`;

let was = null;
function route() {
  const path = location.hash.replace(/^#\/?/, ''), [a, b] = path.split('/');
  closeSheet(); root.oninput = root.onchange = root.onclick = null;
  const R = { '': home, prayer, count, notsure, plans, plan: (r) => plan(r, b), fasting, will: (r) => (!b ? will(r) : b === 'read' ? read(r) : b === 'send' ? send(r) : b === 'messages' ? messages(r) : section(r, b)), guide, settings, about };
  const f = R[a] || home; if (a === 'count') resetNotsure();
  document.documentElement.dataset.ground = a === 'will' ? 'doc' : a === 'fasting' ? 'fast' : a === 'guide' ? 'still' : '';
  const deep = ['count', 'notsure', 'plan', 'guide'].includes(a) || (a === 'will' && b && b !== 'messages');
  document.body.classList.toggle('nobar', deep);
  document.title = TITLES[a] && a ? `${TITLES[a]} | Awda` : 'Awda';
  const tab = { count: 'prayer', notsure: 'prayer', plans: 'prayer', plan: 'prayer' }[a] ?? a;
  document.querySelectorAll('#bar a').forEach((x) => (x.dataset.t === tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  requestAnimationFrame(() => { const c = getComputedStyle(document.documentElement).getPropertyValue('--head').trim(); $('meta[name=theme-color]').content = c; });
  if (path !== was) scrollTo(0, 0); was = path;
  f(root);
}
addEventListener('hashchange', route);
addEventListener('awda:redraw', () => { if (['', '#/'].includes(location.hash)) route(); });
addEventListener('awda:external', () => { if (!document.activeElement?.matches('input,textarea')) route(); });
addEventListener('awda:nosave', () => toast('This phone isn’t letting the app save. Check your storage, or leave private browsing.'));
let dayWas = new Date().toDateString();
document.addEventListener('visibilitychange', () => { if (!document.hidden && new Date().toDateString() !== dayWas) { dayWas = new Date().toDateString(); if (!document.activeElement?.matches('input,textarea')) route(); } });
route();
if (S.will.created || S.qada || S.fast) navigator.storage?.persist?.();

if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { const t = $('#toast'); toast('A new version is ready'); t.insertAdjacentHTML('beforeend', '<button>Reload</button>'); t.querySelector('button').onclick = () => location.reload(); } });
}
