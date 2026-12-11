// Горна лента и голямото заглавие. Лентата идва от chrome.js, за да е еднаква и в самостоятелните страници.
import { siteHeader } from './chrome.js';

// Справочникът включва и областите, и сравненията.
const REF_ROUTES = new Set(['spravochnik', 'regions', 'links']);

export function renderHeader(state) {
  const active = state.route === 'home' ? 'home' : REF_ROUTES.has(state.route) ? 'ref' : state.route === 'why' ? 'why' : null;
  return siteHeader({ active });
}

/**
 * Голямото заглавие под шапката: въпрос, дума и „for dummies“ (Ruslan Display).
 * stamp: печат вдясно, напр. { title: 'ИЗДАНИЕ 2', note: 'ОБНОВЕНО 11.12.2026' }.
 * tail: друг текст вместо „for dummies“ (страницата „Защо“).
 */
export function bigTitle({ question, word, tail = null, stamp = null }) {
  const m = tail
    ? `<span class="d-mark is-plain">${tail}</span>`
    : '<span class="d-mark"><span>for</span> dummies</span>';
  const st = stamp ? `<span class="g-stamp">${stamp.title}${stamp.note ? `<small>${stamp.note}</small>` : ''}</span>` : '';
  return `
  <section class="d-hero">
    <div class="wrap-d">
      ${st ? `<div class="d-hero-top"><p class="d-hero-q">${question}</p>${st}</div>` : `<p class="d-hero-q">${question}</p>`}
      <h1><b>${word}</b>${m}</h1>
    </div>
  </section>
  <div class="d-stripe"></div>`;
}
