import { S, dayOf, qTotal, fastOwed, fastDone } from '../core/store.js';
import { fmtH, fmtG, today, weekday, parse } from '../core/dates.js';
import { head, gear, ic, esc, on, num, pl } from '../core/ui.js';
import { PLANS, target, remaining } from '../core/plans.js';
import { progress } from './will.js';
import { installCard, installDo } from '../core/install.js';

const hello = () => { const h = new Date().getHours(); return h < 4 ? 'Peace be upon you' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
export function home(root) {
  const d = today(), n = dayOf(d).filter(Boolean).length, w = progress();
  let q = 'Today’s five, and the prayers you missed';
  if (S.qada) { const rem = remaining(S.qada); q = `${n} of 5 today`; if (!rem) q += ', all missed prayers made up'; else if (S.plan) { const t = target(S.plan, S.qada, d, qTotal(d)); q += S.plan.id === 'week' ? `, ${PLANS.week.name}` : `, ${Math.min(qTotal(d), t)} of ${t} made up`; } } else if (n) q = `${n} of 5 today`;
  const fd = fastDone(), fo = fastOwed(); const plan = S.fast?.wd?.includes(parse(d).getDay()) && !S.flog[d] && fd < fo;
  const f = !S.fast ? 'Fasts you owe, at your own pace' : fd >= fo && fo ? 'Every fast made up' : plan ? 'Today is one of your fasting days' : `${num(fd)} of ${pl(fo, 'fast')} made up`;
  const wl = !w.started ? 'Write it section by section, send it as a PDF' : w.done === 8 ? 'All 8 sections have something in them' : `${w.done} of 8 sections started`;
  const mod = (href, icon, t, s, c = '') => `<a class="card mod ${c}" href="${href}"><span class="badge">${ic(icon)}</span><span><h2>${t}</h2><span class="soft">${s}</span></span>${ic('next')}</a>`;
  root.innerHTML = `${head({ title: `${hello()}${S.name ? `, ${esc(S.name.split(' ')[0])}` : ''}`, sub: `${weekday(d)} ${fmtG(d)}<br>${fmtH(d, S.off)}`, right: gear })}
  <main class="wrap enter">
    ${mod('#/prayer', 'prayer', 'Prayer', q)}
    ${mod('#/fasting', 'fast', 'Fasting', f, 'fast')}
    ${mod('#/will', 'will', 'My will', wl, 'doc')}
    ${mod('#/guide', 'ihtidar', 'At the time of dying', 'What to do beside someone who is passing')}
    ${installCard()}
  </main>`;
  on(root, installDo);
}
