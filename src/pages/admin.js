// Наръчник „Държавната заплата“: колко хора работят за държавата, колко струват заплатите им,
// за какво отиват и как се сравняват с частните и с ЕС. Данни: Министерски съвет, НСИ, Евростат.
import './admin.css';
import { stackedBar, lineChart } from '../lib/charts.js';
import { POPULATION, YEARS, EUR, REAL_BASE_YEAR, fmt, esc, showValue, toReal } from '../lib/format.js';
import { PAY, PY, PUB, ALL, NAT_WAGE_BGN, perEmployee } from '../data/publicSector.js';
import { pageContext } from '../components/sectionPage.js';
import { bigTitle } from '../components/header.js';
import { sectorWagesSection, SECTOR_ACTIONS } from '../components/sectorWages.js';
import { payByFunctionSection, PBF_ACTIONS } from '../components/payByFunction.js';

const POS = [137693, 132648, 139665, 141784, 142747, 142613, 143381, 143815, 143502, 145802, 145623];
const OCC = [118966, 126808, 128905, 130005, 131278, 131463, 131970, 131644, 131496, 132392, 133275];
const PAYPCT = [9.3, 8.9, 9.1, 9.5, 10.0, 10.7, 11.0, 10.0, 10.5, 11.3, 12.3];
const pctPop = (v, i) => '≈ ' + fmt((v / POPULATION[i]) * 100, 2) + '% от населението';
const DSA = 'Доклади за състоянието на администрацията, Министерски съвет';

// НСИ, изпълнителна власт по нива
const CEN = [51338, 56823, 56478, 56663, 56584, 55846, 55999, 56345, 56314, 56364, 55998];
const TER = [40842, 41519, 41751, 41951, 41552, 41737, 42099, 41998, 42093, 42611, 42448];
const MUN = [33117, 33581, 33924, 34276, 33969, 34160, 34570, 34573, 34758, 35185, 35015];
const REG = [1109, 1117, 1074, 1078, 1048, 1058, 1048, 997, 999, 1013, 1004];

const METRICS = {
  occ: {
    label: 'Заети щатове в държавната администрация (вкл. МВР)', tab: 'Заети щатове', d: 0, suffix: '', good: 'none',
    values: OCC,
    sub: 'Реално заети места в държавната администрация към 31 декември (включва МВР)', source: DSA,
    note: (v, i) => pctPop(v, i),
  },
  pos: {
    label: 'Щатни бройки в държавната администрация (вкл. МВР)', tab: 'Щатни бройки', d: 0, suffix: '', good: 'none',
    values: POS, sub: 'Разрешени места в държавната администрация към 31 декември (за 2015–2017 г. — обща щатна численост)',
    source: DSA, note: (v, i) => pctPop(v, i),
  },
  exec: {
    label: 'Служители в изпълнителната власт', tab: 'Изпълнителна власт', d: 0, suffix: '', good: 'none',
    values: [92180, 98342, 98229, 98614, 98136, 97583, 98098, 98343, 98407, 98975, 98446],
    sub: 'Служители в администрацията на изпълнителната власт, без МВР и Министерството на отбраната',
    source: 'НСИ, служители в администрацията на изпълнителната власт', note: (v, i) => pctPop(v, i),
  },
  pay: {
    label: 'Заплати на всички наети от държавата, млрд. €', tab: 'Заплати на наетите от държавата', d: 2, suffix: '', good: 'none', money: true,
    values: PAY,
    sub: 'Заплати с осигуровките на работодателя на всички, наети от държавата и общините — учители, лекари в държавни болници, полицаи, военни, съдии, администрация и др. Не са само заплатите на администрацията.',
    source: 'Евростат, gov_10a_main (D1)',
    note: (v, i) => {
      const j = PY.indexOf(YEARS[i]);
      return fmt(PAYPCT[i], 1) + '% от БВП' + (j >= 0 ? ` · ≈ ${fmt(perEmployee(j), 0)} € на месец на нает` : '');
    },
  },
  perK: {
    label: 'Наети в държавно управление, отбрана и задължително осигуряване на 1000 души', tab: 'На 1000 души (NACE O)', d: 1, suffix: '', good: 'none',
    values: [30.4, null, null, 31.4, null, 32.9, null, null, 33.6, 33.8, 34.0],
    sub: 'Наети в сектор O по NACE (държавно управление, отбрана, задължително социално осигуряване) на 1000 жители, изчислено. Различен обхват от щатовете в администрацията по-горе.',
    source: 'Евростат, nama_10_a64_e и demo_gind (изчислено)',
  },
};

const METHOD = [
  { title: 'Данните за 2015 г.', text: 'Докладът за 2015 г. отчита щатовете по различен начин и между 2015 и 2016 г. има скок от 7 842 места. Затова сравняваме от 2016 г.' },
  { title: 'Щатни ≠ заети', text: 'Щатните бройки са разрешените места. Заетите са реално попълнените. Двете числа са от годишния доклад на Министерския съвет и включват МВР.' },
  { title: 'Администрация ≠ обществен сектор', text: 'Администрацията са министерства, агенции, областни и общински администрации. Общественият сектор включва още учители, лекари в държавни болници, военни и полицаи.' },
  { title: 'Заплати на наетите от държавата', text: 'Това не са само заплатите на администрацията. Евростат брои възнагражденията на всички наети от държавата и общините — учители, лекари в държавни болници, полицаи, военни, съдии, служители — заедно с осигуровките на работодателя.' },
];

const SOURCES_NOTE = 'Докладът за състоянието на администрацията се приема всяка пролет от Министерския съвет.';
const SOURCES = [
  { href: 'https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp/default/table', title: 'Евростат — gov_10a_exp (COFOG)', text: 'Заплати и осигуровки на наетите по области: образование, сигурност, отбрана, здраве, култура' },
  { href: 'https://www.nsi.bg/statistical-data/173/560', title: 'НСИ — наети лица и заплати по сектори', text: 'Държавни и частни работодатели по икономически дейности, 2020–2024 (Labour_2.1.1, Labour_2.2.1)' },
  { href: 'https://iisda.government.bg/annual_report_file/703_4605', title: 'Доклад за състоянието на администрацията 2025', text: 'Щатни и заети места; докладите за 2015–2024 г. на gov.bg и iisda.government.bg' },
  { href: 'https://www.nsi.bg/sites/default/files/files/data/timeseries/Labour_1.1.5.xlsx', title: 'НСИ — служители в изпълнителната власт', text: 'Централна и териториална администрация' },
  { href: 'https://www.nsi.bg/sites/default/files/files/data/timeseries/Labour_2.1.1.xlsx', title: 'НСИ — наети в обществения сектор', text: 'Средногодишен брой, 2020–2024' },
  { href: 'https://ec.europa.eu/eurostat/databrowser/view/gov_10a_main/default/table', title: 'Евростат — gov_10a_main', text: 'Разходи за възнаграждения' },
];

const CHAPTERS = [
  ['kolko-sa', 'Колко са'],
  ['kolko-struvat', 'Колко струват'],
  ['za-kakvo', 'За какво'],
  ['sravnenie', 'Държавни срещу частни'],
];

/* ---------- Карета, речник, глави ---------- */

const ICONS = {
  remember: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  warning: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01" stroke-linecap="round"/>',
  tech: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.5 2.5M16.5 16.5 19 19M5 19l2.5-2.5M16.5 7.5 19 5" fill="none" stroke-linecap="round"/>',
  tip: '<path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/><path d="M9 19h6M10 22h4" fill="none" stroke-linecap="round"/>',
};
const LABELS = { remember: 'ЗАПОМНЕТЕ', warning: 'ВНИМАНИЕ', tech: 'ТЕХНИЧЕСКО', tip: 'СЪВЕТ' };

/** Каре с икона: „Запомнете“, „Внимание“, „Техническо“ или „Съвет“. */
function box(kind, title, text) {
  return `<div class="d-box is-${kind}"><div class="d-box-icon"><svg width="52" height="52" viewBox="0 0 24 24" fill="#FFE11A" stroke="#111111" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${ICONS[kind]}</svg>${LABELS[kind]}</div>
    <div class="d-box-text"><strong>${title}</strong><p>${text}</p></div></div>`;
}

const glossary = (items) => `<div class="d-glossary"><span>РЕЧНИК ЗА ЧАЙНИЦИ</span><dl>${items.map(([t, d]) =>
  `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></div>`;

const chapter = (n, title, inner, white = false) => `
  <section id="${CHAPTERS[n - 1][0]}" class="d-chapter adm-ch${white ? ' is-white' : ''}">
    <div class="wrap-d">
      <div class="d-ch-head"><div class="d-ch-num" aria-hidden="true">${n}</div><div><span class="d-ch-kicker">Глава ${n}</span><h2>${title}</h2></div></div>
      ${inner}
    </div>
  </section>`;

const pill = (to, label, light = false) =>
  `<a class="d-pill${light ? ' is-light' : ''}" href="#/admin" data-action="scroll-to" data-to="${to}">${label}</a>`;

/* ---------- Година и показатели ---------- */

function yearPick(ctx, id) {
  return `
  <div class="year-picker adm-years">
    <span id="${id}">Изберете година</span>
    <div role="group" aria-labelledby="${id}">${YEARS.map((y) =>
      `<button type="button" class="num" data-action="year" data-year="${y}" aria-pressed="${y === YEARS[ctx.yi]}">${y}</button>`).join('')}</div>
  </div>`;
}

/** Ключът на показателя, избран в тази глава. */
const pickKey = (keys, ctx) => (keys.includes(ctx.state.metric.admin) ? ctx.state.metric.admin : keys[0]);

function delta(m, yi) {
  const v = m.values[yi];
  if (v == null) return `Няма данни за ${YEARS[yi]} г.`;
  if (yi === 0 || m.values[yi - 1] == null) return 'Няма данни за предходна година';
  const diff = ((v - m.values[yi - 1]) / Math.abs(m.values[yi - 1])) * 100;
  return `${diff > 0 ? '▲' : diff < 0 ? '▼' : '■'} ${fmt(Math.abs(diff), 1)}% спрямо ${YEARS[yi - 1]}`;
}

/** Числата за годината като големи карета; с повече от едно — бутони, които сменят графиката. */
function kpis(keys, ctx) {
  const key = pickKey(keys, ctx);
  return `<div class="d-stats">${keys.map((k) => {
    const m = METRICS[k];
    const v = m.values[ctx.yi];
    const note = v != null && m.note ? m.note(v, ctx.yi) : '';
    const inner = `<span>${esc(m.tab)}, ${YEARS[ctx.yi]}</span>
      <strong class="num">${esc(showValue(m, v))}</strong>
      <span class="adm-kpi-delta num">${esc(delta(m, ctx.yi))}</span>
      ${note ? `<span class="adm-kpi-note num">${esc(note)}</span>` : ''}`;
    return keys.length > 1
      ? `<button type="button" class="d-stat adm-kpi${k === key ? ' is-on' : ''}" data-action="metric" data-key="${k}" aria-pressed="${k === key}">${inner}</button>`
      : `<div class="d-stat adm-kpi">${inner}</div>`;
  }).join('')}</div>`;
}

function realToggle(on) {
  const text = on
    ? `Зелената линия показва колко са тези суми в цените от ${REAL_BASE_YEAR} г. — т.е. каква част от ръста е реална и каква идва само от поскъпването. Изчислено с индекса на потребителските цени (ХИПЦ, Евростат).`
    : 'Сумите са в цените на всяка година. Включете, за да видите колко са в днешни цени.';
  return `
    <div class="real-toggle">
      <button type="button" data-action="real" aria-pressed="${on}"><span class="knob" aria-hidden="true"></span>Отчети инфлацията</button>
      <p>${esc(text)}</p>
    </div>`;
}

/** Графика по години за избрания показател от тази глава. */
function trend(keys, ctx, hid) {
  const key = pickKey(keys, ctx);
  const m = METRICS[key];
  const real = m.money && ctx.state.real;
  const missing = YEARS.filter((y, i) => m.values[i] == null);
  return `
  <figure class="card adm-fig" aria-labelledby="${hid}">
    <div class="card-head">
      <div>
        <h3 id="${hid}">${esc(m.label)}, 2015–2025</h3>
        <p class="muted">${esc(m.sub)}</p>
      </div>
      ${keys.length > 1 ? `<div class="seg" role="group" aria-label="Показател">${keys.map((k) =>
        `<button type="button" data-action="metric" data-key="${k}" aria-pressed="${k === key}">${esc(METRICS[k].tab)}</button>`).join('')}</div>` : ''}
    </div>
    ${m.money ? realToggle(ctx.state.real) : ''}
    ${lineChart({
      values: m.values, selectedIndex: ctx.yi, suffix: m.suffix || '',
      alt: real ? toReal(m.values) : null,
      altLabel: `Без инфлацията — в цени от ${REAL_BASE_YEAR} г.`,
      show: (v) => showValue(m, v), title: m.label,
      mainLabel: 'България' + (real ? ' — в цените на съответната година' : ''),
    })}
    <p class="source">Източник: ${esc(m.source)}.${missing.length ? ` Няма данни за ${missing.join(', ')} г.` : ''}</p>
  </figure>`;
}

/* ---------- Блокове с данни ---------- */

function splitBlock({ yi, year }) {
  const tot = CEN[yi] + TER[yi];
  const parts = [
    ['Централна администрация', CEN[yi], '#111111'],
    ['Общински администрации', MUN[yi], '#178A3E'],
    ['Други териториални звена', TER[yi] - MUN[yi] - REG[yi], '#1E9C8C'],
    ['Областни администрации', REG[yi], '#FFE11A'],
  ];
  return `
  <section class="card" aria-labelledby="split-h">
    <div class="card-head"><div>
      <h3 id="split-h">Къде работят, ${year} г.</h3>
      <p class="muted">Служители в изпълнителната власт към 31 декември, без МВР и Министерството на отбраната. Общо: <strong class="num admin-strong">${fmt(tot, 0)}</strong></p>
    </div></div>
    ${stackedBar(parts.map(([label, value, color]) => ({ label, value, color })), 36)}
    <ul class="admin-split">${parts.map(([name, v, color]) => `
      <li><i class="sw" style="background:${color}"></i><span>${esc(name)}</span>
        <span class="num"><strong>${fmt((v / tot) * 100, 1)}%</strong> · ${fmt(v, 0)}</span></li>`).join('')}</ul>
    <p class="source">Източник: НСИ, служители в администрацията на изпълнителната власт.</p>
  </section>`;
}

function publicBlock({ year }) {
  const pMax = Math.max(...PUB);
  return `
  <section class="card" aria-labelledby="pub-h">
    <div class="card-head"><div>
      <h3 id="pub-h">Обществен сектор</h3>
      <p class="muted">Наети в обществения сектор (училища, болници, администрация, МВР, армия и др.) — средно за годината и дял от всички наети.</p>
    </div></div>
    <ol class="admin-rows">${PY.map((y, i) => `
      <li${y === year ? ' class="is-on"' : ''}>
        <span class="num">${y}</span>
        <span class="bar" aria-hidden="true"><span style="width:${((PUB[i] / pMax) * 100).toFixed(1)}%;background:var(--leaf)"></span></span>
        <span class="num"><strong>${fmt(PUB[i], 0)}</strong> · ${fmt((PUB[i] / ALL[i]) * 100, 1)}%</span>
      </li>`).join('')}</ol>
    <p class="source">Източник: НСИ, наети лица по сектори (2020–2024).</p>
  </section>`;
}

function euBlock() {
  return `
  <section class="card admin-eu" aria-labelledby="eu-h">
    <h3 id="eu-h">Сравнение с ЕС, 2024 г.</h3>
    <div class="adm-table">
      <table class="data admin-eu-table">
        <thead><tr><th scope="col"><span class="admin-sr">Показател</span></th><th scope="col">България</th><th scope="col">ЕС-27</th></tr></thead>
        <tbody>
          <tr><th scope="row">Заети в държавно управление и отбрана на 1000 души</th><td><strong>33,8</strong></td><td>31,9</td></tr>
          <tr><th scope="row">Дял от всички наети</th><td><strong>8,15%</strong></td><td>7,64%</td></tr>
        </tbody>
      </table>
    </div>
    <p class="source">Източник: Евростат, nama_10_a64_e и demo_gind (сравнение, изчислено).</p>
  </section>`;
}

function costBlock({ year }) {
  return `
  <section class="card" aria-labelledby="cost-h">
    <div class="card-head"><div>
      <h3 id="cost-h">Колко струва средно един нает в обществения сектор</h3>
      <p class="muted">Разходите за заплати на целия държавен сектор, разделени на броя наети в обществения сектор.</p>
    </div></div>
    <div class="adm-table">
      <table class="data">
        <thead><tr>
          <th scope="col">Година</th>
          <th scope="col">Разходи за заплати, млрд. €</th>
          <th scope="col">Наети в обществения сектор</th>
          <th scope="col">≈ На служител, € на месец<br><span class="muted small">с осигуровките на работодателя</span></th>
          <th scope="col">Средна брутна заплата в страната, € на месец<br><span class="muted small">без осигуровките на работодателя</span></th>
        </tr></thead>
        <tbody>${PY.map((y, j) => `
          <tr${y === year ? ' class="is-on"' : ''}>
            <th scope="row">${y}</th>
            <td>${fmt(PAY[YEARS.indexOf(y)], 2)}</td>
            <td>${fmt(PUB[j], 0)}</td>
            <td><strong>${fmt(perEmployee(j), 0)}</strong></td>
            <td>${fmt(NAT_WAGE_BGN[j] / EUR, 0)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="muted small">Пример за 2024 г.: 11,89 млрд. € ÷ 561 551 наети ÷ 12 месеца ≈ ${fmt(perEmployee(4), 0)} € на месец. Числото включва около 19% осигуровки на работодателя, затова не е равно на брутната заплата.</p>
    <p class="source">Източници: Евростат, gov_10a_main (D1); НСИ, наети лица в обществения сектор и средна заплата.</p>
  </section>`;
}

/* ---------- Страницата ---------- */

const page = {
  id: 'admin',
  bleed: true,
  docTitle: 'Държавната заплата for dummies',
  defaultYear: 2025,
  defaultMetric: 'occ',
  order: ['occ', 'pos', 'exec', 'pay', 'perK'],
  metrics: METRICS,
  method: METHOD,
  sourcesNote: SOURCES_NOTE,
  sources: SOURCES,
  render(state) {
    const ctx = pageContext(page, state);
    const { yi, year } = ctx;
    const i16 = YEARS.indexOf(2016);
    const last = YEARS.length - 1;
    const occGrowth = ((OCC[last] - OCC[i16]) / OCC[i16]) * 100;
    const popDrop = ((POPULATION[i16] - POPULATION[last]) / POPULATION[i16]) * 100;
    const pj = PY.length - 1;
    const pubShare = (PUB[pj] / ALL[pj]) * 100;
    const perEmp = perEmployee(pj);
    const natWage = NAT_WAGE_BGN[pj] / EUR;
    const pyj = PY.includes(year) ? PY.indexOf(year) : year < PY[0] ? 0 : pj;

    return `
    ${bigTitle({ question: 'Чудите се колко хора плаща държавата и колко ни струват?', word: 'Държавната заплата' })}
    <section class="d-intro">
      <div class="wrap-d">
        <p class="d-slogan">Наръчник за тези, които плащат заплатите!</p>
        <p class="d-lead">Учители, лекари, полицаи, военни, съдии и чиновници: колко са, колко струват заплатите им, за какво отиват парите и дали държавата плаща повече от частните фирми.</p>
        <p class="g-meta"><span>Тема: Държавата</span><span>Издание 2 · 11.12.2026</span></p>
        <nav class="d-pills" id="sadarzhanie" aria-label="Глави">
          ${CHAPTERS.map(([to, l], n) => pill(to, `${n + 1} · ${l}`)).join('')}
          ${pill('pishtov', 'Пищов', true)}
        </nav>
      </div>
    </section>
    <div class="d-rule"></div>

    <section class="g-new-wrap">
      <div class="wrap-d">
        <div class="g-new"><span class="g-new-num" aria-hidden="true">2</span><div>
          <h2>Какво ново в издание 2</h2>
          <ul>
            <li>Разделът стана наръчник в четири глави: колко са, колко струват, за какво и сравнение с частните.</li>
            <li>Всяка глава започва с обяснение с прости думи и завършва с речник.</li>
            <li>Карета „Запомнете“ и „Внимание“ за нещата, които лесно се объркват: щатни и заети места, администрация и обществен сектор.</li>
            <li>Пищов накрая: най-важното на едно място. Данните и графиките са същите.</li>
          </ul>
        </div></div>
      </div>
    </section>

    ${chapter(1, 'Колко хора работят за държавата', `
      <p class="d-body">Има два кръга. Малкият е <b>администрацията</b>: министерства, агенции, областни и общински администрации и МВР. Големият е целият <b>обществен сектор</b>: заедно с тях учители, лекари в държавни болници, военни и служители в държавни фирми.</p>
      ${yearPick(ctx, 'year-1')}
      ${kpis(['occ', 'pos', 'exec'], ctx)}
      ${trend(['occ', 'pos', 'exec'], ctx, 'trend-1')}
      ${box('remember', `В администрацията с МВР работят ${fmt(OCC[last], 0)} души (${YEARS[last]}).`, `Това е с ${fmt(occGrowth, 0)}% повече от 2016 г., докато населението е намаляло с ${fmt(popDrop, 0)}%.`)}
      ${box('remember', 'Щатни ≠ заети.', `${METHOD[1].text} През ${YEARS[last]} г. разрешените места са ${fmt(POS[last], 0)}, заетите — ${fmt(OCC[last], 0)}.`)}
      ${box('warning', 'Не сравнявайте с 2015 г.', METHOD[0].text)}
      <div class="split">${splitBlock(ctx)}${publicBlock(ctx)}</div>
      ${box('remember', `В обществения сектор работи почти всеки четвърти нает: ${fmt(pubShare, 1)}% (${PY[pj]}).`, METHOD[2].text)}
      ${glossary([
        ['Щатна бройка', 'едно разрешено работно място в администрацията, заето или не.'],
        ['Заета бройка', 'щатна бройка, на която реално има назначен човек.'],
        ['Администрация', 'министерства, агенции, областни и общински администрации.'],
        ['Изпълнителна власт', 'правителството и всичко под него; тук без МВР и отбраната.'],
        ['Обществен сектор', 'всички работодатели на държавата и общините: училища, болници, армия, полиция, държавни фирми.'],
        ['Централна администрация', 'министерствата, държавните агенции и комисиите.'],
      ])}
    `)}

    ${chapter(2, 'Колко струват заплатите им', `
      <p class="d-body">Евростат събира на едно място заплатите на <b>всички</b>, които държавата и общините плащат: учители, лекари, полицаи, военни, съдии, служители. Заедно с осигуровките, които плаща държавата като работодател.</p>
      ${yearPick(ctx, 'year-2')}
      <div class="d-stats">
        <div class="d-stat"><span>Заплати, ${year}</span><strong class="num">${fmt(PAY[yi], 2)} млрд. €</strong></div>
        <div class="d-stat is-dark"><span>Дял от БВП, ${year}</span><strong class="num">${fmt(PAYPCT[yi], 1)}%</strong></div>
        <div class="d-stat"><span>На нает, ${PY[pyj]}</span><strong class="num">≈ ${fmt(perEmployee(pyj), 0)} €</strong><span class="adm-kpi-note">на месец, с осигуровките</span></div>
      </div>
      ${box('remember', `${fmt(PAYPCT[last], 1)}% от БВП през ${YEARS[last]} г. срещу ${fmt(PAYPCT[0], 1)}% през ${YEARS[0]} г.`, METHOD[3].text)}
      ${trend(['pay'], ctx, 'trend-2')}
      ${costBlock(ctx)}
      ${box('warning', 'Средната сума на нает е оценка.', 'Тя смесва два източника, които не обхващат точно едни и същи хора. Разходите са на Евростат за сектор „Държавно управление“. Броят наети е на НСИ и включва и държавните предприятия, които Евростат не брои там. Затова резултатът е приблизителен.')}
      ${box('tip', 'Сравнявайте ябълки с ябълки.', `${fmt(perEmp, 0)} € на месец (${PY[pj]}) е с осигуровките на работодателя. Средната брутна заплата в страната (${fmt(natWage, 0)} €) е без тях. Осигуровките са около 19% отгоре.`)}
      ${glossary([
        ['БВП', 'стойността на всичко, произведено в страната за година.'],
        ['Осигуровки на работодателя', 'вноските, които работодателят плаща отгоре на брутната заплата.'],
        ['Сектор „Държавно управление“', 'държавата, общините, НОИ, здравната каса и някои държавни фирми и болници заедно.'],
        ['Отчети инфлацията', 'показва сумите в цените на последната година, за да се види реалният ръст.'],
      ])}
    `, true)}

    ${chapter(3, 'За какво отиват парите', `
      <p class="d-body">Същите заплати, разделени по области: образование, сигурност, отбрана, здраве, култура и т.н. Подредете ги по сума или по това колко пъти са нараснали.</p>
      ${yearPick(ctx, 'year-3')}
      ${payByFunctionSection(ctx)}
      ${box('warning', 'В здравеопазването не са повечето лекари.', 'Тук са само наетите в сектор „Държавно управление“. Държавните болници и фирми са търговски дружества и не влизат.')}
      ${box('tech', 'Защо няма средна заплата по области?', 'Евростат публикува колко струват заплатите във всяка област, но не и колко души работят там. Без броя хора средна заплата не може да се смята.')}
      ${glossary([
        ['COFOG', 'международната класификация на разходите на държавата по области: образование, отбрана, здраве и т.н.'],
        ['Реално', 'след като се извади поскъпването на живота.'],
        ['ХИПЦ', 'хармонизираният индекс на потребителските цени, с който Евростат мери инфлацията.'],
      ])}
    `)}

    ${chapter(4, 'Държавни срещу частни заплати', `
      <p class="d-body">Във всеки сектор има и държавни, и частни работодатели. Сравнете средната брутна заплата при двата вида и вижте къде държавата плаща повече. Накрая: колко души работят в държавното управление у нас и средно в ЕС.</p>
      ${yearPick(ctx, 'year-4')}
      ${sectorWagesSection(ctx)}
      ${box('warning', 'Една и съща заплата не значи една и съща работа.', 'Сравнението в един сектор не отчита разликите в длъжностите, квалификацията и работното време. Под 1 000 наети средната стойност е неустойчива.')}
      ${kpis(['perK'], ctx)}
      ${trend(['perK'], ctx, 'trend-4')}
      ${euBlock()}
      ${box('remember', 'На 1000 души у нас в държавното управление работят малко повече хора, отколкото средно в ЕС.', '33,8 срещу 31,9 през 2024 г.; 8,15% от всички наети срещу 7,64%.')}
      ${glossary([
        ['Брутна заплата', 'заплатата в договора, преди данъка и осигуровките на човека.'],
        ['Държавни работодатели', 'министерства, общини, училища, болници и държавни фирми (БДЖ, НЕК, ББР, БНБ и др.).'],
        ['NACE O', 'сектор „Държавно управление и отбрана; задължително социално осигуряване“ в европейската класификация на дейностите.'],
        ['ЕС-27', 'средното за 27-те страни в Европейския съюз.'],
      ])}
    `, true)}

    <section id="pishtov" class="d-cheat">
      <div class="wrap-d">
        <h2>Пищов</h2>
        <ol>
          <li>В администрацията с МВР са заети ${fmt(OCC[last], 0)} щата (${YEARS[last]}): с ${fmt(occGrowth, 0)}% повече от 2016 г., при ${fmt(popDrop, 0)}% по-малко население.</li>
          <li>Щатните бройки са разрешените места (${fmt(POS[last], 0)}), заетите — реално попълнените.</li>
          <li>Администрацията е малка част от обществения сектор: там работят ${fmt(PUB[pj], 0)} души, почти всеки четвърти нает (${PY[pj]}).</li>
          <li>Заплатите на всички наети от държавата струват ${fmt(PAY[last], 2)} млрд. €, ${fmt(PAYPCT[last], 1)}% от БВП (${YEARS[last]}), срещу ${fmt(PAYPCT[0], 1)}% през ${YEARS[0]} г.</li>
          <li>Средно ≈ ${fmt(perEmp, 0)} € на месец на нает с осигуровките (${PY[pj]}). Това е оценка от два източника.</li>
          <li>На 1000 души у нас в държавното управление и отбраната работят 33,8 души, в ЕС — 31,9 (2024).</li>
        </ol>
        <div class="refs adm-refs">
          <strong class="kicker" style="color:var(--sun)">Източници</strong>
          <p>${esc(SOURCES_NOTE)}</p>
          <ul>${SOURCES.map((s) => `<li><a href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.title)}</a> — ${esc(s.text)}</li>`).join('')}</ul>
        </div>
      </div>
    </section>

    <section class="g-history">
      <div class="wrap-d">
        <h2>История на промените</h2>
        <ul>
          <li><strong>11.12.2026 · Издание 2:</strong> преработен като наръчник: глави, карета и пищов.</li>
          <li><strong>5.11.2026 · Издание 1:</strong> първа версия.</li>
        </ul>
      </div>
    </section>`;
  },
  actions: { ...SECTOR_ACTIONS, ...PBF_ACTIONS },
};

export default page;
