/* Installing to the phone. Android offers a button; iPhone needs two taps that only the person can do. */
import { S, save } from './store.js';
import { ic, sheet, toast } from './ui.js';
let ask = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; dispatchEvent(new CustomEvent('awda:redraw')); });
addEventListener('appinstalled', () => { ask = null; navigator.storage?.persist?.(); });
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const installCard = (always) => (installed() || (S.seen.install && !always) ? '' : `<section class="card stack"><div><h3>Put Awda on your home screen</h3><p class="soft" style="margin-top:4px">It opens like any app, works with no internet, and your phone keeps what you write safer.</p></div>
  <div class="row"><button class="btn sm" data-do="install">${ic('download', 's')} Add it</button>${always ? '' : '<button class="btn sm quiet" data-do="noinstall">Not now</button>'}</div></section>`);
export const installDo = {
  async install() {
    if (ask) { ask.prompt(); await ask.userChoice; ask = null; return; }
    sheet(ios() ? `<ol class="how"><li><span>Open this page in Safari, then tap the Share button at the bottom of the screen.</span></li><li><span>Scroll down and tap <b>Add to Home Screen</b>.</span></li><li><span>Tap <b>Add</b>. Awda appears next to your other apps.</span></li></ol>
      <p class="note" style="margin-top:18px">Do this before you write much. On iPhone the home screen app keeps its own storage, so what you typed in Safari doesn’t move across by itself. If you’ve already started, save a backup in Settings and open it in the installed app.</p>`
      : '<ol class="how"><li><span>Open your browser’s menu, the three dots.</span></li><li><span>Tap <b>Install app</b> or <b>Add to Home screen</b>.</span></li></ol>', {}, { title: 'Add to your home screen' });
  },
  noinstall(b) { S.seen.install = 1; save(); b.closest('.card').remove(); toast('You can find this again in Settings'); },
};
