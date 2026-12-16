import { S, save, replaceAll, wipe } from '../core/store.js';
import { head, ic, on, esc, toast, confirm, $ } from '../core/ui.js';
import { today, fmtH, fmtG } from '../core/dates.js';
import { installCard, installDo, installed } from '../core/install.js';
import * as M from '../core/media.js';

export function settings(root) {
  root.innerHTML = `${head({ title: 'Settings', back: '#/' })}<main class="wrap">
    <section class="card stack"><div class="field"><label for="nm">Your name</label><input class="in" id="nm" value="${esc(S.name)}" maxlength="120" dir="auto" autocomplete="name"></div>
      <div class="field"><span class="lab">Hijri date<small style="display:block">If the moon was sighted on a different day where you are, move it.</small></span><div class="seg">${[[-1, 'Day before'], [0, 'As counted'], [1, 'Day after']].map(([v, t]) => `<button data-do="off" data-v="${v}" aria-pressed="${S.off === v}">${t}</button>`).join('')}</div><p id="hd" class="soft">Today is ${fmtH(today(), S.off)}</p></div></section>
    ${installed() ? '' : installCard(true)}
    <section class="card stack"><div><h3>Your backup</h3><p class="soft" style="margin-top:4px">Everything you enter lives on this phone and nowhere else. Save a backup file now and then, and keep it private: it holds your will.</p>${S.backup ? `<p class="soft small" style="margin-top:6px">Last saved ${fmtG(S.backup)}</p>` : ''}</div>
      <button class="btn sm" data-do="exp">${ic('download', 's')} Save a backup</button><label class="btn sm ghost" style="cursor:pointer">${ic('sync', 's')} Open a backup<input type="file" id="imp" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px"></label></section>
    <section class="card" style="padding-block:6px"><a class="art" style="grid-template-columns:30px 1fr 22px" href="#/about"><span>${ic('info')}</span><span><b>About and sources</b><span class="small">Where the rulings come from, and what’s been reviewed</span></span>${ic('next', 's')}</a></section>
    <button class="link" style="justify-self:center" data-do="wipe">${ic('trash', 's')} Erase everything on this phone</button></main>`;
  root.oninput = (e) => { if (e.target.id === 'nm') { S.name = e.target.value.trim(); save(); } };
  root.onchange = async (e) => {
    if (e.target.id !== 'imp') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return; let o;
    try { o = JSON.parse(await f.text()); if (o.app !== 'awda' || !o.state?.v) throw 0; } catch { toast('That isn’t an Awda backup file.'); return; }
    confirm('Open this backup?', `It was saved on ${fmtG(o.at)}. It replaces everything in the app on this phone.`, 'Replace with the backup', async () => { replaceAll(o.state); for (const [id, u] of Object.entries(o.media || {})) { try { await M.put(id, await (await fetch(u)).blob()); } catch { /* skip one file, keep the rest */ } } location.hash = '#/'; toast('Your backup is open'); });
  };
  on(root, { ...installDo, off(b) { S.off = +b.dataset.v; save(); settings(root); },
    async exp(b) {
      b.disabled = true; const media = {}; let skipped = 0;
      for (const x of [...S.will.photos, ...S.will.msgs]) { const bl = await M.get(x.id).catch(() => null); if (!bl) continue; if (bl.size > 40e6) { skipped++; continue; } media[x.id] = await M.b64(bl); }
      S.backup = today(); save(); const f = new File([JSON.stringify({ app: 'awda', at: today(), state: S, media })], `awda-backup-${today()}.json`, { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); settings(root); toast(skipped ? `Backup saved. ${skipped} long video was too large, so send yourself a copy of it.` : 'Backup saved');
    },
    wipe() { confirm('Erase everything?', 'Your prayers, fasts, will and recordings are deleted from this phone. Without a backup they can’t be brought back.', 'Erase everything', async () => { await M.clear().catch(() => {}); wipe(); location.hash = '#/'; toast('Everything is erased'); }, true); } });
}

const SRC = [
  ['Making up prayers', 'Any hour, any order between days, the smaller number if unsure, travel prayers made up short', 'A Guide to Religious Laws, M. H. Falah-Zadeh (Imam Khomeini, with the verdicts of Sayyid Khamenei)', 'https://al-islam.org/node/141537'],
  ['Order within one day', 'Dhuhr before Asr, Maghrib before Isha', 'Islamic Laws, Sayyid Sistani', 'https://www.sistani.org/english/book/48/2266/'],
  ['One extra prayer after each daily prayer', 'The idea behind Double Day', 'Qada (missed) Prayers, al-islam.org', 'https://al-islam.org/media/qada-missed-prayers'],
  ['Making up fasts', 'Before the next Ramadan, breaking it after noon, illness that lasts the year', 'The Rules on Prayer and Fasting, office of Sayyid Khamenei', 'https://www.leader.ir/en/book/241?sn=32628'],
  ['Giving food for a delay', 'One mudd, 750 grams', 'Monthly Ahkam, office of Sayyid Khamenei', 'https://www.leader.ir/en/content/25746/MONTHLY-AHKAM-May-2022'],
  ['The one third in a will', '', 'Practical Laws of Islam, Sayyid Khamenei', 'https://www.leader.ir/en/book/pdf/t/23/5230'],
  ['The 1,452 poles', 'From Najaf to Karbala', 'al-islam.org', 'https://al-islam.org/node/43475'],
];
export function about(root) {
  root.innerHTML = `${head({ title: 'About and sources', back: '#/settings' })}<main class="wrap">
    <section class="card stack"><h2>Still to be reviewed</h2><p>The English wording of the will, the rulings and the guide for the time of dying hasn’t been checked by a scholar yet. The will and the guide are translated from the Arabic version of Awda. For anything you’re unsure about, ask the office of the scholar you follow.</p></section>
    <section class="card"><h2 style="margin-bottom:6px">Where things come from</h2>${SRC.map(([t, s, w, u]) => `<a class="art" style="grid-template-columns:1fr 22px" href="${u}" target="_blank" rel="noopener"><span><b>${t}</b><span class="small" style="display:block">${s ? `${s}.<br>` : ''}${w}</span></span>${ic('next', 's')}</a>`).join('')}</section>
    <section class="card stack"><h2>Your privacy</h2><p>No account, no ads, no tracking. What you enter stays on this phone. Your will goes online only when you prepare a link for someone. It’s locked first, the key is only in the link, and it’s deleted after 90 days.</p></section>
    <p class="soft small" style="text-align:center">Awda, English edition. Version ${__VERSION__}</p></main>`;
}
