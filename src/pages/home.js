// Начало: голямото заглавие с търсене, най-новите наръчници, всички наръчници (филтър, подредба) и RSS.
// Подредено за много наръчници: корици само за последните четири, всички останали са редове.
import { esc } from '../lib/format.js';
import { mark, ICON_RSS } from '../components/chrome.js';
import { ARTICLES, TOPICS, showDate, edition, updated } from '../articles.js';

const LATEST = 4;
const topicOf = (a) => TOPICS.find((t) => t.id === a.topic);
const titleClass = (t) => (t.length > 26 ? ' is-longer' : t.length > 12 ? ' is-long' : '');
/** „Издание 2 · 11 декември 2026“ или само датата. */
const stamp = (a) => (edition(a) > 1 ? `Издание ${edition(a)} · ${showDate(updated(a))}` : showDate(a.date));

function book(a) {
  const topic = topicOf(a);
  return `<a class="d-book" href="${esc(a.href)}">
    <span class="d-cover">
      <span class="d-cover-top"><small>${esc(topic ? topic.label : '')}</small><span class="d-book-title${titleClass(a.title)}" title="${esc(a.title)}">${esc(a.title)}</span></span>
      <span class="d-cover-stripe"></span>
      <span class="d-cover-body">${mark()}
        <span class="d-cover-big"><strong class="num">${esc(a.big)}</strong><span>${esc(a.bigNote || '')}</span></span>
      </span>
    </span>
    <span class="d-book-stamp">${esc(stamp(a))}</span>
  </a>`;
}

function row(a) {
  const topic = topicOf(a);
  return `<a class="g-row" href="${esc(a.href)}">
    <span class="g-row-topic">${esc(topic ? topic.label : '')}</span>
    <span class="g-row-main"><span class="g-row-title">${esc(a.title)} ${mark()}</span><span class="g-row-dek">${esc(a.dek)}</span></span>
    <span class="g-row-side"><strong class="num">${esc(a.big)}</strong><span>${esc(stamp(a))}</span></span>
  </a>`;
}

const norm = (s) => s.toLocaleLowerCase('bg');
/** Наръчниците, които отговарят на търсенето (заглавие, описание, тема). */
export function search(q, list = ARTICLES) {
  const n = norm(q.trim());
  if (!n) return list;
  return list.filter((a) => norm(`${a.title} ${a.dek} ${a.bigNote || ''} ${topicOf(a)?.label || ''}`).includes(n));
}

/** Списъкът под „Всички наръчници“: търсене → тема → подредба. */
export function listFor({ q = '', topic = 'all', sort = 'new' } = {}) {
  const found = search(q).filter((a) => topic === 'all' || a.topic === topic);
  return sort === 'az'
    ? [...found].sort((a, b) => a.title.localeCompare(b.title, 'bg'))
    : [...found].sort((a, b) => updated(b).localeCompare(updated(a)));
}

function listHtml(ui) {
  const list = listFor(ui);
  if (list.length) return list.map(row).join('');
  return `<p class="g-empty">Няма наръчник за „${esc(ui.q)}“. Потърсете в <a href="#/spravochnik">справочника</a>.</p>`;
}

function chipsHtml(ui) {
  const found = search(ui.q);
  const chips = [{ id: 'all', label: 'Всички' }, ...TOPICS];
  return chips.map((c) => {
    const n = c.id === 'all' ? found.length : found.filter((a) => a.topic === c.id).length;
    return `<button type="button" data-action="topic" data-topic="${c.id}" aria-pressed="${ui.topic === c.id}">${esc(c.label)} <span>${n}</span></button>`;
  }).join('');
}

/** Карето „Защо for dummies?“ — на началото и на собствена страница. */
export function whyBox({ heading = 'h2' } = {}) {
  return `
  <div class="d-box">
    <div class="d-box-icon"><span style="width:72px;height:72px;border-radius:50%;background:var(--sun);border:3px solid var(--ink);display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900" aria-hidden="true">?</span>ЗАЩО ТАКА</div>
    <div class="d-box-text" style="gap:14px">
      <${heading} style="font-size:clamp(30px,4vw,42px);font-weight:900;line-height:1.05;letter-spacing:-.02em">Защо „for dummies“?</${heading}>
      <p style="font-size:19px">„For Dummies“ (буквално „за глупаци“) е поредица от наръчници на английски. Първата книга, „DOS For Dummies“ от Дан Гукин, излиза през 1991 г. и обяснява компютрите на хора, които се плашат от тях. След нея идват хиляди заглавия: за данъци, вино, китара, почти всичко.</p>
      <p style="font-size:19px">Идеята е проста: никой не е глупав, просто темата е обяснена зле. Книгите говорят с човешки думи, дават едно нещо наведнъж и отбелязват важното с карета „Запомнете“ и „Внимание“. Тук правим същото с всякакви теми.</p>
      <div class="d-why-foot">
        <a href="https://www.dummies.com/">Поредицата: dummies.com</a>
        <span>Сайтът не е свързан с Wiley и поредицата For Dummies. „For Dummies“ е тяхна търговска марка.</span>
      </div>
    </div>
  </div>`;
}

const PROMO = `
  <a class="promo" href="https://dobrinov.github.io/history-book-2050/">
    <span class="promo-mark" aria-hidden="true"><span>1989</span><i></i><i></i><i></i><span style="text-align:right">2026</span></span>
    <span class="promo-text">
      <span class="promo-tags"><b>Друг проект</b><span>Генерирано от изкуствен интелект</span></span>
      <strong>България, 1989–2026 · Дългата промяна</strong>
      <p>Прехода, разказан като учебник по история от 2050 г.: всяко правителство с оценка по пет измерения, сравнение с Румъния, Хърватия, Полша и ЕС, и раздел „Какво ако?“ с пет алтернативни пътя след 1989 г.</p>
      <span class="promo-go">Отворете учебника →</span>
    </span>
  </a>`;

/** Състоянието на началото; темата може да дойде от адреса (#/?tema=sofia). */
function homeUi(state) {
  const ui = (state.ui.home ||= { q: '', sort: 'new', topic: null });
  if (ui.topic == null) ui.topic = TOPICS.some((t) => t.id === state.tema) ? state.tema : 'all';
  ui.q ??= '';
  ui.sort ??= 'new';
  return ui;
}

export default {
  id: 'home',
  bleed: true,
  render(state) {
    const ui = homeUi(state);
    const latest = [...ARTICLES].sort((a, b) => updated(b).localeCompare(updated(a))).slice(0, LATEST);
    return `
    <section class="d-hero">
      <div class="wrap-d">
        <p class="d-hero-q">Чудите се как работи нещо?</p>
        <h1><b>Обяснено</b><span class="d-mark is-plain">for dummies</span></h1>
        <label class="g-search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
          <span class="sr-only">Търсене в наръчниците</span>
          <input type="search" data-input="search" value="${esc(ui.q)}" placeholder="Търсете в ${ARTICLES.length} наръчника: данъци, София, бюджет…" autocomplete="off">
        </label>
      </div>
    </section>
    <div class="d-stripe"></div>

    <section class="d-section" aria-labelledby="latest-h">
      <div class="wrap-d">
        <div class="g-head-row"><h2 id="latest-h">Най-нови</h2><span>Нови наръчници и нови издания</span></div>
        <div class="d-shelf is-latest">${latest.map(book).join('')}</div>
      </div>
    </section>

    <section class="d-section" aria-labelledby="all-h">
      <div class="wrap-d">
        <div class="g-head-row" style="border-top:8px solid var(--ink);padding-top:28px">
          <h2 id="all-h">Всички наръчници <span id="g-count">${listFor(ui).length}</span></h2>
          <div class="g-toggle" role="group" aria-label="Подредба">
            <button type="button" data-action="sort" data-sort="new" aria-pressed="${ui.sort === 'new'}">Нови</button>
            <button type="button" data-action="sort" data-sort="az" aria-pressed="${ui.sort === 'az'}">А–Я</button>
          </div>
        </div>
        <div class="d-chips" id="g-chips" role="group" aria-label="Тема">${chipsHtml(ui)}</div>
        <div class="g-rows" id="g-list" aria-live="polite">${listHtml(ui)}</div>
      </div>
    </section>

    <section class="d-home-end">
      <div class="wrap-d">
        <div class="g-subscribe">
          <div class="g-subscribe-text">
            <span class="g-subscribe-icon" aria-hidden="true">${ICON_RSS.replace('width="14" height="14"', 'width="30" height="30"')}</span>
            <div><h2>Следете за нови наръчници с RSS</h2><p>В емисията идват и новите издания на наръчниците, с какво е ново в тях.</p></div>
          </div>
          <div class="d-pills">
            <a class="d-pill" href="./feed.xml">Абонирайте се: feed.xml</a>
            <a class="d-pill is-light" href="https://aboutfeeds.com/">Какво е RSS?</a>
          </div>
        </div>
        ${whyBox()}
        <div class="d-glossary">
          <span>КАК СЕ ЧЕТЕ НАРЪЧНИК</span>
          <dl>
            <div><dt>Глави</dt><dd>всеки наръчник е разделен на кратки глави, по една тема.</dd></div>
            <div><dt>Карета</dt><dd>„Запомнете“, „Внимание“, „Техническо“ и „Съвет“ показват важното.</dd></div>
            <div><dt>Пищов</dt><dd>накрая няколко реда, които стигат да запомните всичко.</dd></div>
            <div><dt>Издания</dt><dd>когато има нови факти, наръчникът се обновява, а отгоре пише какво е ново.</dd></div>
            <div><dt>Справочник</dt><dd>всички числа, ставки и думи от наръчниците, на едно място.</dd></div>
          </dl>
        </div>
        ${PROMO}
      </div>
    </section>`;
  },
  actions: {
    topic: (el, { state, update }) => update({ ui: { ...state.ui, home: { ...homeUi(state), topic: el.dataset.topic } } }),
    sort: (el, { state, update }) => update({ ui: { ...state.ui, home: { ...homeUi(state), sort: el.dataset.sort } } }),
  },
  // Търсенето обновява само списъка, за да не губи полето фокуса.
  inputs: {
    search: (el, { state }) => {
      const ui = homeUi(state);
      ui.q = el.value;
      const list = document.getElementById('g-list');
      if (list) list.innerHTML = listHtml(ui);
      const chips = document.getElementById('g-chips');
      if (chips) chips.innerHTML = chipsHtml(ui);
      const count = document.getElementById('g-count');
      if (count) count.textContent = String(listFor(ui).length);
    },
  },
};
