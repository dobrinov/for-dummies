// Горна лента: лента от знамето, лого, „Анализи“, „Данни“ и меню „Теми“ с всички раздели.
import { GROUPS, findPage } from '../pages/registry.js';
import { esc } from '../lib/format.js';
import { hashFor } from '../lib/state.js';

const BLOG_ROUTES = new Set(['home', 'budget-2027']);

export function renderHeader(state) {
  const open = state.navOpen;
  const inTopics = Boolean(findPage(state.route));
  const panel = open ? `
    <nav id="nav-panel" class="nav-panel" aria-label="Всички теми">
      <div class="wrap nav-grid">
        ${GROUPS.map((g) => `
          <div class="nav-group">
            <span class="eyebrow-dark">${esc(g.label)}</span>
            ${g.pages.map((p) => `
              <a href="${hashFor(p.id)}" class="nav-link${p.id === state.route ? ' is-current' : ''}"${p.id === state.route ? ' aria-current="page"' : ''}>
                <strong>${esc(p.label)}</strong><span>${esc(p.desc)}</span>
              </a>`).join('')}
          </div>`).join('')}
      </div>
    </nav>` : '';
  const link = (href, label, on) => `<a class="nav-top${on ? ' is-current' : ''}" href="${href}"${on ? ' aria-current="page"' : ''}>${label}</a>`;
  return `
  <header class="site-header">
    <div class="flag-band" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="wrap header-row">
      <a class="logo" href="${hashFor('home')}">
        <span class="flag-mark" aria-hidden="true"><span></span><span></span><span></span></span>
        <span>България в цифри</span>
      </a>
      <nav class="nav-main" aria-label="Основно меню">
        ${link(hashFor('home'), 'Анализи', BLOG_ROUTES.has(state.route))}
        ${link(hashFor('data'), 'Данни', state.route === 'data')}
        <button type="button" class="nav-toggle${open || inTopics ? ' is-open' : ''}" data-action="toggle-nav" aria-expanded="${open}" aria-controls="nav-panel">
          Теми
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="${open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>
        </button>
      </nav>
    </div>
    ${panel}
  </header>`;
}
