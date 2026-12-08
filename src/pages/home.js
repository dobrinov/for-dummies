// Начало: голямото заглавие, рафтът с наръчници, защо „for dummies“ и други проекти.
import { esc } from '../lib/format.js';
import { hashFor } from '../lib/state.js';
import { bigTitle } from '../components/header.js';
import { ARTICLES, TOPICS, showDate } from '../articles.js';

function book(a) {
  const topic = TOPICS.find((t) => t.id === a.topic);
  return `<a class="d-book" href="${esc(a.href)}">
    <span class="d-cover">
      <span class="d-cover-top"><small>${esc(topic ? topic.label : '')}</small><span class="d-book-title">${esc(a.title)}</span></span>
      <span class="d-cover-stripe"></span>
      <span class="d-cover-body"><i>for dummies</i>
        <span class="d-cover-big"><strong class="num">${esc(a.big)}</strong><span>${esc(a.bigNote || '')}</span></span>
      </span>
    </span>
    <span class="d-book-dek">${esc(a.dek)}</span>
    <span class="d-book-date">${esc(showDate(a.date))}</span>
  </a>`;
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

export default {
  id: 'home',
  bleed: true,
  render(state) {
    const ui = (state.ui.home ||= { topic: 'all' });
    const list = ARTICLES.filter((a) => ui.topic === 'all' || a.topic === ui.topic);
    const chips = [{ id: 'all', label: 'Всички' }, ...TOPICS];
    return `
    ${bigTitle({ question: 'Чудите се как работи нещо?', word: 'Обяснено' })}
    <section class="d-intro">
      <div class="wrap-d">
        <p class="d-slogan">Сложните неща, обяснени просто!</p>
        <p class="d-lead">Наръчници за всичко, за което сте се чудили: от парите и държавата до науката и ежедневието. На български, с човешки думи и с източник за всеки факт. Заглавията са на английски: „for dummies“, като известните книги.</p>
        <nav class="d-pills" aria-label="Наръчници">
          ${ARTICLES.map((a) => `<a class="d-pill" href="${esc(a.href)}">${esc(a.title)}</a>`).join('')}
          <a class="d-pill is-light" href="${hashFor('spravochnik')}">Справочник</a>
        </nav>
      </div>
    </section>
    <div class="d-rule"></div>

    <section class="d-section" aria-labelledby="shelf-h">
      <div class="wrap-d">
        <div class="d-ch-head">
          <div class="d-ch-num">${ARTICLES.length}</div>
          <div><span class="d-ch-kicker">Наръчника досега</span><h2 id="shelf-h">Рафтът</h2></div>
        </div>
        <div class="d-chips" role="group" aria-label="Тема">
          ${chips.map((c) => `<button type="button" data-action="topic" data-topic="${c.id}" aria-pressed="${ui.topic === c.id}">${esc(c.label)}</button>`).join('')}
        </div>
        <div class="d-shelf">${list.map(book).join('')}</div>
      </div>
    </section>

    <section class="d-home-end">
      <div class="wrap-d">
        ${whyBox()}
        <div class="d-glossary">
          <span>КАК СЕ ЧЕТЕ НАРЪЧНИК</span>
          <dl>
            <div><dt>Глави</dt><dd>всеки наръчник е разделен на кратки глави, по една тема.</dd></div>
            <div><dt>Карета</dt><dd>„Запомнете“, „Внимание“, „Техническо“ и „Съвет“ показват важното.</dd></div>
            <div><dt>Пищов</dt><dd>накрая няколко реда, които стигат да запомните всичко.</dd></div>
            <div><dt>Справочник</dt><dd>всички числа, ставки и думи от наръчниците, на едно място.</dd></div>
          </dl>
        </div>
        ${PROMO}
      </div>
    </section>`;
  },
  actions: {
    topic: (el, { state, update }) => update({ ui: { ...state.ui, home: { topic: el.dataset.topic } } }),
  },
};
