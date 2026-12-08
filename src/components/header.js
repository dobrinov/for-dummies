// Горна лента: „stuff for dummies“ и трите посоки — наръчници, справочник, защо се казва така.
import { hashFor } from '../lib/state.js';

// Справочникът включва и областите, и сравненията.
const REF_ROUTES = new Set(['spravochnik', 'regions', 'links']);

export function renderHeader(state) {
  const link = (href, label, on) => `<a href="${href}"${on ? ' aria-current="page"' : ''}>${label}</a>`;
  return `
  <header class="d-header">
    <div class="wrap-d d-header-row">
      <a class="d-logo" href="${hashFor('home')}">stuff <i>for dummies</i></a>
      <nav class="d-nav" aria-label="Основно меню">
        ${link(hashFor('home'), 'Наръчници', state.route === 'home')}
        ${link(hashFor('spravochnik'), 'Справочник', REF_ROUTES.has(state.route))}
        ${link(hashFor('why'), 'Защо „for dummies“?', state.route === 'why')}
      </nav>
    </div>
  </header>`;
}

/** Голямото заглавие под шапката: въпрос, дума и „for dummies“. */
export function bigTitle({ question, word, tail = 'for dummies' }) {
  return `
  <section class="d-hero">
    <div class="wrap-d">
      <p class="d-hero-q">${question}</p>
      <h1><b>${word}</b>${tail ? `<i>${tail}</i>` : ''}</h1>
    </div>
  </section>
  <div class="d-stripe"></div>`;
}
