import './styles.css';
import './blog.css';
import './dummies.css';
import { initBn } from './lib/bn.js';
import { state, update, onChange, syncFromHash } from './lib/state.js';
import { renderHeader } from './components/header.js';
import { renderSectionPage } from './components/sectionPage.js';
import { PAGES } from './pages/index.js';
import { findPage } from './pages/registry.js';
import { shareUrl } from './lib/share.js';

const app = document.getElementById('app');

// Старите адреси водят към новото място: разделите с данни — в справочника, бюджетът — в наръчника.
export const REDIRECTS = {
  population: 'spravochnik?tema=hora', income: 'spravochnik?tema=hora', health: 'spravochnik?tema=hora',
  economy: 'spravochnik?tema=pari', budget: 'spravochnik?tema=pari', taxes: 'spravochnik?tema=pari',
  security: 'spravochnik?tema=darzhava', justice: 'spravochnik?tema=darzhava',
  energy: 'spravochnik?tema=sreda', data: 'spravochnik',
};
const PAGE_REDIRECTS = { 'budget-2027': './budget-2027-for-dummies.html' };

function syncShareUrl() {
  const next = shareUrl(location.pathname, location.hash, state.route);
  if (next) history.replaceState(history.state, '', next);
}

function render({ routeChanged } = {}) {
  if (PAGE_REDIRECTS[state.route]) { window.location.replace(PAGE_REDIRECTS[state.route]); return; }
  if (REDIRECTS[state.route]) { window.location.replace('#/' + REDIRECTS[state.route]); return; }
  const page = PAGES[state.route] || PAGES.home;
  const body = page.render ? page.render(state) : renderSectionPage(page, state);
  const info = findPage(state.route);
  const name = page.docTitle || (info && info.label);
  document.title = name ? `${name} — stuff for dummies` : 'stuff for dummies — сложните неща, обяснени просто';
  const scroll = window.scrollY;
  const main = page.bleed ? `<main class="main-bleed">${body}</main>` : `<main class="wrap main">${body}</main>`;
  app.innerHTML = `${renderHeader(state)}${main}${footer()}`;
  syncShareUrl();
  if (routeChanged) window.scrollTo(0, 0);
  else window.scrollTo(0, scroll);
}

function footer() {
  return `<footer class="site-footer"><div class="wrap footer-row">
    <span>stuff <i>for dummies</i> · сложните неща, обяснени просто. Не е свързан с поредицата For Dummies на Wiley.</span>
    <span><a href="https://github.com/dobrinov/stuff-for-dummies">GitHub</a> · <a href="https://dobrinov.github.io/history-book-2050/">Дългата промяна, 1989–2026</a></span>
  </div></footer>`;
}

// Всички действия минават през data-action.
const ACTIONS = {
  'toggle-nav': () => update({ navOpen: !state.navOpen }),
  year: (el) => update({ year: Number(el.dataset.year) }),
  metric: (el) => update({ metric: { ...state.metric, [state.route]: el.dataset.key } }),
  'map-metric': (el) => update({ mapMetric: { ...state.mapMetric, [state.route]: el.dataset.key } }),
  'pick-region': (el) => {
    const id = Number(el.dataset.id);
    update({ region: state.region === id ? null : id });
  },
  'select-region': (el) => update({ region: el.value === '' ? null : Number(el.value) }),
  'clear-region': () => update({ region: null }),
  real: () => update({ real: !state.real }),
};

function handle(e, type) {
  const el = e.target.closest('[data-action]');
  if (!el || !app.contains(el)) return;
  const name = el.dataset.action;
  if (type === 'click' && el.tagName === 'SELECT') return;
  if (type === 'change' && el.tagName !== 'SELECT') return;
  const page = PAGES[state.route];
  const fn = ACTIONS[name] || (page && page.actions && page.actions[name]);
  if (fn) {
    e.preventDefault();
    fn(el, { state, update });
  }
}

app.addEventListener('click', (e) => handle(e, 'click'));
app.addEventListener('change', (e) => handle(e, 'change'));
// Плъзгачи и търсене: страницата сама обновява част от себе си, без да прерисува всичко.
app.addEventListener('input', (e) => {
  const el = e.target.closest('[data-input]');
  const page = PAGES[state.route];
  const fn = el && page && page.inputs && page.inputs[el.dataset.input];
  if (fn) fn(el, { state });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.navOpen) update({ navOpen: false });
});
// Затваря менюто при навигация.
app.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#/"]');
  if (a && state.navOpen) state.navOpen = false;
});

initBn(app);
onChange(render);
window.addEventListener('hashchange', syncFromHash);
syncFromHash();

// Позволява тестове и отстраняване на грешки от конзолата.
window.__bgc = { state, update, findPage };
