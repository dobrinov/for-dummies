// Справочник: всичко, което не е част от наръчник — показатели, ставки, речник и източници.
// Наръчниците разказват; тук числата стоят, за да се намерят, когато трябват.
import { YEARS, fmt, esc, showValue } from '../lib/format.js';
import { metricRow } from '../lib/bn.js';
import { hashFor } from '../lib/state.js';
import { DATA_TABS } from './data.js';
import { MIN, CAP, EE, ER, MIN_BY_YEAR, CAP_BY_YEAR, YRS } from './taxes2027.js';

// Четирите теми и кои раздели влизат в тях.
export const THEMES = [
  { id: 'hora', label: 'Хора', tabs: ['Население', 'Доходи', 'Здраве и образование'] },
  { id: 'pari', label: 'Пари', tabs: ['Икономика', 'Бюджет и дълг', 'Данъци'] },
  { id: 'darzhava', label: 'Държава', tabs: ['Администрация', 'Сигурност', 'Правосъдие'] },
  { id: 'sreda', label: 'Среда', tabs: ['Енергетика'] },
];

/** Всички показатели като плосък списък: тема, раздел, показател. */
export function indicators() {
  const out = [];
  for (const t of DATA_TABS) {
    const theme = THEMES.find((x) => x.tabs.includes(t.label));
    for (const key of t.page.order) out.push({ theme: theme ? theme.id : 'hora', group: t.label, m: t.page.metrics[key] });
  }
  return out;
}

// Думите от „Речник за чайници“ в наръчниците.
export const GLOSSARY = [
  ['БВП', 'стойността на всичко, произведено в страната за година.', 'Бюджет 2027', './budget-2027-for-dummies.html'],
  ['Бруто', 'заплатата в договора, преди удръжките.', 'Данъци', '#/taxes-2027'],
  ['Дефицит', 'колко повече харчим, отколкото събираме. Покрива се с нов дълг.', 'Бюджет 2027', './budget-2027-for-dummies.html'],
  ['ЕСС 2010', 'общата европейска счетоводна методика. С нея ЕС сравнява всички страни.', 'Бюджет 2027', './budget-2027-for-dummies.html'],
  ['КФП', 'консолидираната фискална програма: касовият бюджет по българската методика.', 'Бюджет 2027', './budget-2027-for-dummies.html'],
  ['Нето', 'това, което идва по сметката.', 'Данъци', '#/taxes-2027'],
  ['Сектор „Държавно управление“', 'държавата, общините, НОИ, здравната каса и някои държавни фирми и болници заедно.', 'Бюджет 2027', './budget-2027-for-dummies.html'],
  ['Таван на осигуровките', 'най-високата заплата, върху която се плащат осигуровки.', 'Данъци', '#/taxes-2027'],
  ['УПФ', 'универсален пенсионен фонд: втората пенсия, на ваша лична сметка.', 'Данъци', '#/taxes-2027'],
  ['Цена на труда', 'брутото плюс осигуровките, които плаща работодателят.', 'Данъци', '#/taxes-2027'],
];

const eur2 = (v) => '€' + fmt(v, 2);
const yi = (y) => YRS.indexOf(y);

function ratesTable() {
  const rows = [
    ['Минимална заплата', eur2(MIN_BY_YEAR[yi(2025)]), eur2(MIN[2026]), eur2(MIN[2027])],
    ['Таван на осигуровките', eur2(CAP_BY_YEAR[yi(2025)]), `€2 111,64 → ${eur2(CAP[2026])} от 1.08`, eur2(CAP[2027])],
    ['Данък върху дохода', '10%', '10%', '10%'],
    ['Осигуровки, служител', fmt(EE, 2) + '%', fmt(EE, 2) + '%', fmt(EE, 2) + '%'],
    ['Осигуровки, работодател', fmt(ER, 2) + '%', fmt(ER, 2) + '%', fmt(ER, 2) + '%'],
    ['ДДС · печалба · дивидент', '20% · 10% · 5%', '20% · 10% · 5%', '20% · 10% · 5%'],
  ];
  return `<div class="ref-box"><table class="ref-table">
    <thead><tr><th scope="col">На месец</th><th scope="col">2025</th><th scope="col">2026</th><th scope="col">2027 · проект</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td class="num">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function sources(list) {
  const count = new Map();
  for (const { m } of list) {
    const name = (m.source || 'Друг').split(/[,;(]/)[0].trim();
    count.set(name, (count.get(name) || 0) + 1);
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]);
}

export default {
  id: 'spravochnik',
  bleed: true,
  docTitle: 'Справочник',
  render(state) {
    const all = indicators();
    const tema = THEMES.some((t) => t.id === state.tema) ? state.tema : 'all';
    const list = all.filter((x) => tema === 'all' || x.theme === tema);
    const groups = [...new Set(list.map((x) => x.group))];
    const q = ((state.ui.spravochnik || {}).q || '').trim().toLowerCase();
    const hit = (m, g) => !q || (m.label + ' ' + g).toLowerCase().includes(q);
    const chips = [{ id: 'all', label: 'Всички', n: all.length }, ...THEMES.map((t) => ({ ...t, n: all.filter((x) => x.theme === t.id).length }))];
    const rows = groups.map((g) => `
      <div class="ref-grp" data-grp${list.some((x) => x.group === g && hit(x.m, g)) ? '' : ' hidden'}>
        <div class="ref-group">${esc(g)}</div>
        ${list.filter((x) => x.group === g).map(({ m }) => `<div data-q="${esc((m.label + ' ' + g).toLowerCase())}"${hit(m, g) ? '' : ' hidden'}>${metricRow({
          label: m.label, src: m.source, years: YEARS, values: m.values, eu: m.eu || null, show: (v) => showValue(m, v),
        })}</div>`).join('')}
      </div>`).join('');
    const side = [
      ['pokazateli', 'Показатели', all.length], ['stavki', 'Ставки и прагове', ''], ['rechnik', 'Речник', GLOSSARY.length], ['iztochnici', 'Източници', ''],
    ];
    return `
    <section class="d-hero">
      <div class="wrap-d">
        <p class="d-hero-q">Трябва ви едно число? Тук е.</p>
        <h1><b>Справочник</b></h1>
        <p style="margin:10px auto 0;color:var(--sand);font-size:18px;line-height:1.5;max-width:640px">Всички показатели, ставки и думи от наръчниците, на едно място. Без разказ: число, години, източник.</p>
        <label class="ref-search">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
          <span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Търсене в показателите</span>
          <input type="search" data-input="ref-q" value="${esc((state.ui.spravochnik || {}).q || '')}" placeholder="Търсете: заплата, дълг, ток, затворници…" autocomplete="off">
        </label>
      </div>
    </section>
    <div class="d-stripe"></div>

    <div class="wrap-d ref-layout">
      <nav class="ref-side" aria-label="Раздели на справочника">
        <span>РАЗДЕЛИ</span>
        ${side.map(([id, label, n], i) => `<a href="#/spravochnik" data-action="ref-jump" data-to="${id}"${i === 0 ? ' class="is-on"' : ''}>${label}<span>${n}</span></a>`).join('')}
        <a href="${hashFor('regions')}">Области <span>28</span></a>
        <a href="${hashFor('links')}">Сравнения</a>
      </nav>

      <div class="ref-main">
        <section id="ref-pokazateli" aria-labelledby="ref-pok-h">
          <div class="d-ch-head">
            <div class="d-ch-num" aria-hidden="true">#</div>
            <div><span class="d-ch-kicker">Последна стойност · ${YEARS[0]} → днес</span><h2 id="ref-pok-h">Показатели</h2></div>
          </div>
          <div class="d-chips" role="group" aria-label="Тема">
            ${chips.map((c) => `<button type="button" data-action="ref-tema" data-tema="${c.id}" aria-pressed="${tema === c.id}">${esc(c.label)} <span style="opacity:.7">${c.n}</span></button>`).join('')}
          </div>
          <div class="ref-list">${rows}<p class="ref-empty" data-empty${list.some((x) => hit(x.m, x.group)) ? ' hidden' : ''}>Нищо не намерихме. Опитайте с друга дума.</p></div>
          <p class="bn-src">Кликнете ред за всички години и сравнение с ЕС.</p>
        </section>

        <section id="ref-stavki" aria-labelledby="ref-st-h">
          <h2 id="ref-st-h">Ставки и прагове</h2>
          <p class="d-body" style="font-size:17px">Числата, които наръчниците ползват в сметките. Осигуровките са за служител, роден след 1959 г.</p>
          ${ratesTable()}
        </section>

        <section id="ref-rechnik" aria-labelledby="ref-re-h">
          <h2 id="ref-re-h">Речник</h2>
          <div class="d-glossary ref-glossary"><dl>
            ${GLOSSARY.map(([t, d, g, href]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)} <a href="${esc(href)}">→ ${esc(g)}</a></dd></div>`).join('')}
          </dl></div>
        </section>

        <section id="ref-iztochnici" aria-labelledby="ref-iz-h">
          <h2 id="ref-iz-h">Източници</h2>
          <div class="ref-cards">${sources(all).map(([name, n]) => `<div><strong>${esc(name)}</strong><span>${n} ${n === 1 ? 'показател' : 'показателя'}</span></div>`).join('')}</div>
        </section>
      </div>
    </div>`;
  },
  actions: {
    'ref-tema': (el, { update }) => update({ tema: el.dataset.tema === 'all' ? null : el.dataset.tema }),
    'ref-jump': (el) => document.getElementById('ref-' + el.dataset.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  },
  inputs: {
    // Филтрира редовете на място, за да не губи полето фокуса.
    'ref-q': (el, { state }) => {
      const q = el.value.trim().toLowerCase();
      state.ui.spravochnik = { q: el.value };
      const root = el.closest('main');
      let shown = 0;
      root.querySelectorAll('[data-grp]').forEach((g) => {
        let any = false;
        g.querySelectorAll('[data-q]').forEach((r) => { const ok = !q || r.dataset.q.includes(q); r.hidden = !ok; if (ok) { any = true; shown++; } });
        g.hidden = !any;
      });
      const empty = root.querySelector('[data-empty]');
      if (empty) empty.hidden = shown > 0;
    },
  },
};
