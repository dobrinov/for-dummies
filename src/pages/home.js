// Начало на блога: страната в три числа, всички анализи и други проекти.
import { POPULATION, YEARS, fmt, esc } from '../lib/format.js';
import { stripes } from '../lib/bn.js';
import { hashFor } from '../lib/state.js';
import { ARTICLES, TOPICS, showDate } from '../articles.js';
import income from './income.js';
import { B2027 } from './budget2027.js';

function lastKnown(values) {
  let i = values.length - 1;
  while (i > 0 && values[i] == null) i--;
  return i;
}

function hero() {
  const pop = POPULATION[POPULATION.length - 1];
  const pop0 = POPULATION[0];
  const gdp = income.metrics.gdpPps.values;
  const gi = lastKnown(gdp);
  return stripes([
    {
      big: fmt(pop / 1e6, 2) + ' млн.', label: 'души живеят в България', src: `НСИ, 31.12.${YEARS[YEARS.length - 1]}`,
      value: pop, max: pop0, mark: pop0, tick: 'white', href: hashFor('population'),
      more: `С ${fmt((1 - pop / pop0) * 100, 1)}% по-малко от ${fmt(pop0 / 1e6, 2)} млн. през ${YEARS[0]} г. — сивата черта.`,
    },
    {
      big: fmt(gdp[gi]) + '%', label: 'от средния доход в ЕС', src: `Евростат, ${YEARS[gi]}`,
      value: gdp[gi], max: 100, mark: gdp[0], tick: 'green', href: hashFor('income'),
      more: `БВП на човек по покупателна способност. През ${YEARS[0]} г. беше ${fmt(gdp[0])}% — сивата черта.`,
    },
    {
      big: fmt(B2027.deficitPct, 1) + '%', label: 'дефицит през 2027 г.', src: 'МФ, проектобюджет',
      value: B2027.deficitPct, max: 6, mark: 3, tick: 'red', href: '#/budget-2027',
      more: 'Таванът на ЕС е 3% — сивата черта. Скалата стига до 6%.',
    },
  ]);
}

function postRow(a) {
  const topic = TOPICS.find((t) => t.id === a.topic);
  return `<a class="post" href="${esc(a.href)}">
    <span class="post-big num">${esc(a.big)}</span>
    <span class="post-text"><span class="post-title">${esc(a.title)}</span><span class="post-dek">${esc(a.dek)}</span></span>
    <span class="post-meta">${esc(topic ? topic.label : '')} · ${esc(showDate(a.date))}</span>
  </a>`;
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
  render(state) {
    const ui = (state.ui.home ||= { topic: 'all' });
    const list = ARTICLES.filter((a) => ui.topic === 'all' || a.topic === ui.topic);
    const chips = [{ id: 'all', label: 'Всички' }, ...TOPICS];
    return `
    <div class="blog">
      <section class="stack-lg" aria-labelledby="hero-h">
        <h1 id="hero-h">Страната в три числа</h1>
        <p class="lead">Анализи на важни теми с официални данни. Посочете ред за контекст, кликнете за целия анализ.</p>
        ${hero()}
      </section>

      <section class="stack" aria-labelledby="posts-h">
        <div class="section-head">
          <h2 id="posts-h" class="kicker">Анализи</h2>
          <div class="chips" role="group" aria-label="Тема">
            ${chips.map((c) => `<button type="button" data-action="topic" data-topic="${c.id}" aria-pressed="${ui.topic === c.id}">${esc(c.label)}</button>`).join('')}
          </div>
        </div>
        <div class="post-list">${list.map(postRow).join('')}</div>
      </section>

      ${PROMO}
    </div>`;
  },
  actions: {
    topic: (el, { state, update }) => update({ ui: { ...state.ui, home: { topic: el.dataset.topic } } }),
  },
};
