// guide.js — общата рамка за самостоятелните наръчници в public/ (напр. budget-2027-for-dummies.html).
// Страницата има <body data-guide="<id от articles.js>">, ./guide.css и този скрипт; той добавя шапката,
// лентата „← Всички наръчници“, края с картите и долната лента. Самите страници нямат свои.
import { findArticle } from './articles.js';
import { siteHeader, guideBar, guideEnd, siteFooter, initProgress } from './components/chrome.js';

function mount() {
  const body = document.body;
  const a = findArticle(body.dataset.guide || '');
  const opts = { standalone: true };
  body.insertAdjacentHTML('afterbegin', siteHeader({ active: 'home', ...opts }) + (a ? guideBar(a, opts) : ''));
  body.insertAdjacentHTML('beforeend', (a ? guideEnd(a, opts) : '') + siteFooter(opts));
  // „Съдържание“ води до навигацията по глави.
  if (!document.getElementById('sadarzhanie')) {
    const nav = document.querySelector('nav[aria-label="Глави"]');
    if (nav) nav.id = 'sadarzhanie';
    else document.querySelectorAll('.g-toc').forEach((el) => el.setAttribute('href', '#'));
  }
  initProgress();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
else mount();
