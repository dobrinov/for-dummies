// Общата рамка на сайта и на всеки наръчник: шапка, лента „← Всички наръчници“, край и долна лента.
// Едни и същи функции рисуват и приложението (#/…), и самостоятелните страници (./….html чрез guide.js),
// затова пътят към началото не може да се различава от наръчник на наръчник.
import { esc } from '../lib/format.js';
import { TOPICS, nextArticle } from '../articles.js';

// Темите на наръчниците → темата в справочника, където са числата им.
const REF_TEMA = { budget: 'pari', taxes: 'pari', state: 'darzhava' };

/** Адрес вътре в сайта: самостоятелните страници стигат до приложението през „./“. */
const to = (href, standalone) => (standalone && href.startsWith('#/') ? './' + href : href);
const home = (standalone) => (standalone ? './' : '#/');

const ICON_BACK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>';
export const ICON_RSS = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3 3a10 10 0 0 1 10 10"/><path d="M3 7.5A5.5 5.5 0 0 1 8.5 13"/><circle cx="3.5" cy="12.5" r="1" fill="currentColor"/></svg>';

/** „for dummies“ в текст: винаги Ruslan Display. */
export const mark = (text = 'for dummies') => `<span class="d-mark-inline">${text}</span>`;

/** Горната черна лента. active: 'home' | 'ref' | 'why' | null. */
export function siteHeader({ active = null, standalone = false } = {}) {
  const link = (href, label, on) => `<a href="${href}"${on ? ' aria-current="page"' : ''}>${label}</a>`;
  return `
  <header class="d-header">
    <div class="wrap-d d-header-row">
      <a class="d-logo" href="${home(standalone)}">stuff&nbsp;${mark()}</a>
      <nav class="d-nav" aria-label="Основно меню">
        ${link(home(standalone), 'Наръчници', active === 'home')}
        ${link(to('#/spravochnik', standalone), 'Справочник', active === 'ref')}
        ${link(to('#/why', standalone), 'Защо „for dummies“?', active === 'why')}
      </nav>
    </div>
  </header>`;
}

/** Лентата под шапката на всеки наръчник: назад към всички, къде сте, напредък, съдържание. */
export function guideBar(a, { standalone = false } = {}) {
  const topic = TOPICS.find((t) => t.id === a.topic);
  const topicHref = to(`#/?tema=${a.topic}`, standalone);
  const toc = standalone
    ? '<a class="g-toc" href="#sadarzhanie">Съдържание</a>'
    : `<a class="g-toc" href="${esc(a.href)}" data-action="scroll-to" data-to="sadarzhanie">Съдържание</a>`;
  return `
  <div class="g-bar">
    <div class="wrap-d g-bar-row">
      <a class="g-back" href="${home(standalone)}">${ICON_BACK}Всички наръчници</a>
      <nav class="g-crumbs" aria-label="Къде сте">
        <a href="${topicHref}">${esc(topic ? topic.label : '')}</a> <span aria-hidden="true">/</span> <b>${esc(a.title)} ${mark()}</b>
      </nav>
      <div class="g-bar-tools">
        <div class="g-progress" aria-hidden="true"><i></i></div>
        ${toc}
      </div>
    </div>
  </div>`;
}

/** Краят на всеки наръчник: всички наръчници, следващият, справочникът. */
export function guideEnd(a, { standalone = false } = {}) {
  const next = nextArticle(a);
  const tema = REF_TEMA[a.topic];
  const nextTopic = next && TOPICS.find((t) => t.id === next.topic);
  return `
  <section class="g-end" aria-label="Край на наръчника">
    <div class="wrap-d">
      <span class="g-end-label">Прочетохте „${esc(a.title)} ${mark('for dummies')}“</span>
      <div class="g-end-cards">
        <a class="is-home" href="${home(standalone)}">${ICON_BACK.replace('width="16" height="16"', 'width="28" height="28"')}<strong>Всички наръчници</strong></a>
        ${next ? `<a class="is-next" href="${esc(to(next.href, standalone))}"><small>Следващ · ${esc(nextTopic ? nextTopic.label : '')}</small><strong>${esc(next.title)} ${mark()}&nbsp;→</strong></a>` : ''}
        <a href="${to(`#/spravochnik${tema ? `?tema=${tema}` : ''}`, standalone)}"><small>Всички числа</small><strong>Справочник&nbsp;→</strong></a>
      </div>
    </div>
  </section>`;
}

/** Долната лента на всяка страница. */
export function siteFooter({ standalone = false } = {}) {
  return `
  <footer class="g-footer">
    <div class="wrap-d g-footer-row">
      <span>stuff ${mark()} · сложните неща, обяснени просто. Не е свързан с поредицата For Dummies на Wiley.</span>
      <span class="g-footer-links">
        <a class="g-rss" href="./feed.xml">${ICON_RSS}RSS</a>
        <a href="https://github.com/dobrinov/stuff-for-dummies">GitHub</a>
        <a href="https://dobrinov.github.io/history-book-2050/">Дългата промяна, 1989–2026</a>
      </span>
    </div>
  </footer>`;
}

let progressOn = false;
/** Лентата за напредък в .g-bar следи колко от страницата е прочетено. */
export function initProgress() {
  if (progressOn || typeof window === 'undefined') return;
  progressOn = true;
  const set = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    document.querySelectorAll('.g-progress i').forEach((i) => { i.style.width = pct.toFixed(1) + '%'; });
  };
  window.addEventListener('scroll', set, { passive: true });
  window.addEventListener('resize', set);
  set();
}
