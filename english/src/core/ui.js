import { ICONS } from './icons.js';
import { lattice } from './ornament.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (n, c = '') => `<span class="i ${c}">${ICONS[n] || ''}</span>`;
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const pl = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const head = ({ title, sub = '', back = '', right = '', extra = '' }) => `<header class="head">${lattice()}
  <div class="headrow">${back ? `<a class="ib" href="${back}" aria-label="Back">${ic('prev')}</a>` : ''}<div class="grow"></div>${right}</div>
  <h1>${title}</h1>${sub ? `<p class="hsub">${sub}</p>` : ''}${extra}</header>`;
export const gear = `<a class="ib" href="#/settings" aria-label="Settings">${ic('gear')}</a>`;

/** Wire buttons by data-do name. */
export function on(root, map) {
  root.onclick = (e) => { const b = e.target.closest('[data-do]'); if (!b || b.disabled || !root.contains(b)) return; const f = map[b.dataset.do]; if (f) f(b, e); };
}

let tT;
export function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`; t.classList.add('show');
  if (undo) t.querySelector('button').onclick = () => { t.classList.remove('show'); undo(); };
  clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), undo ? 5200 : 3000);
}

let closer = null;
export function sheet(html, map = {}, { title = '' } = {}) {
  closeSheet(); $('#toast').classList.remove('show');
  const w = document.createElement('div'); w.className = 'sheetwrap'; const prev = document.activeElement;
  w.innerHTML = `<div class="scrim"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><div class="grab"></div>
    <div class="shead"><h2>${title}</h2><button class="ib flat" data-do="x" aria-label="Close">${ic('close')}</button></div><div class="sbody">${html}</div></section>`;
  document.body.append(w); document.body.classList.add('locked');
  const key = (e) => { if (e.key === 'Escape') closeSheet(); };
  addEventListener('keydown', key);
  closer = () => { removeEventListener('keydown', key); document.body.classList.remove('locked'); w.classList.remove('in'); setTimeout(() => w.remove(), reduced() ? 0 : 220); closer = null; prev?.focus?.({ preventScroll: true }); };
  w.querySelector('.scrim').onclick = closeSheet;
  on(w, { x: closeSheet, ...map });
  requestAnimationFrame(() => { w.classList.add('in'); w.querySelector('.sheet').focus({ preventScroll: true }); });
  return w;
}
export const closeSheet = () => closer?.();

export const confirm = (title, body, yes, fn, danger) => sheet(`<p class="lead">${body}</p><div class="stack gap"><button class="btn ${danger ? 'warn' : ''}" data-do="y">${yes}</button><button class="btn ghost" data-do="x">Cancel</button></div>`, { y: () => { closeSheet(); fn(); } }, { title });

/** A number with minus and plus, and typing. */
export const stepper = (id, label, val, hint = '') => `<div class="step"><label for="${id}">${label}${hint ? `<small>${hint}</small>` : ''}</label><div class="stepbox">
  <button type="button" data-do="dec" data-for="${id}" aria-label="Less ${label}">${ic('minus')}</button><input id="${id}" inputmode="numeric" pattern="[0-9]*" value="${val || ''}" placeholder="0" maxlength="6" autocomplete="off">
  <button type="button" data-do="inc" data-for="${id}" aria-label="More ${label}">${ic('plus')}</button></div></div>`;
export const val = (id) => Math.max(0, parseInt(($(`#${id}`)?.value || '').replace(/\D/g, ''), 10) || 0);
export const steps = (fn) => ({
  dec: (b) => { const i = $(`#${b.dataset.for}`); i.value = Math.max(0, val(b.dataset.for) - 1) || ''; fn(); },
  inc: (b) => { const i = $(`#${b.dataset.for}`); i.value = val(b.dataset.for) + 1; fn(); },
});
