// Наръчник „Данъци for dummies“: плъзгач за заплатата, кой плаща, колко се събира и къде отива.
import './taxes2027.css';
import { fmt, esc, EUR } from '../lib/format.js';
import { bars, live, metricRow } from '../lib/bn.js';
import { bigTitle } from '../components/header.js';
import { B2027 } from './budget2027.js';
import { T } from './taxes.js';

// Осигуровки за служител, роден след 1959 г., III категория труд, % от осигурителния доход.
// КСО и ЗБДОО; ставките за 2027 г. не се променят. Трудова злополука — най-ниската група, 0,4%.
export const RATES = [
  { label: 'Пенсия, първи стълб', ee: 6.58, er: 8.22, dest: 'НОИ, фонд „Пенсии“', fill: '#111111' },
  { label: 'Втора пенсия', ee: 2.2, er: 2.8, dest: 'личната сметка в УПФ', fill: '#0F6B2E' },
  { label: 'Здраве', ee: 3.2, er: 4.8, dest: 'НЗОК', fill: '#178A3E' },
  { label: 'Болнични, майчинство, безработица, злополука', ee: 1.8, er: 3.1, dest: 'НОИ', fill: '#1E9C8C' },
];
export const EE = RATES.reduce((s, r) => s + r.ee, 0); // 13,78%
export const ER = RATES.reduce((s, r) => s + r.er, 0); // 18,92%
export const PIT = 0.10;

// Минимална заплата и максимален осигурителен доход, €/месец.
// 2026: МРЗ €620,20; таван €2 111,64 до юли, €2 300 от 1.08.2026. 2027: проектобюджет — МРЗ €660, таван €2 400.
export const MIN = { 2026: 620.20, 2027: 660 };
export const CAP = { 2026: 2300, 2027: 2400 };

export const PERSONAS = [
  { tag: 'Минимална · 2026', when: 'днес', gross: MIN[2026], cap: CAP[2026], pair: 1 },
  { tag: 'Минимална · 2027', when: 'от 1 януари', gross: MIN[2027], cap: CAP[2027], pair: 0 },
  { tag: 'На тавана · 2026', when: 'днес', gross: CAP[2026], cap: CAP[2026], pair: 3 },
  { tag: 'На тавана · 2027', when: 'от 1 януари', gross: CAP[2027], cap: CAP[2027], pair: 2 },
];

const cents = (v) => Math.round(v * 100) / 100;
/** Заплата → осигуровки, данък, нето и цена на труда (на месец), закръглени до цент като във фиш. */
export function payslip(gross, cap) {
  const base = Math.min(gross, cap);
  const ee = cents((base * EE) / 100);
  const er = cents((base * ER) / 100);
  const pit = cents((gross - ee) * PIT);
  const net = gross - ee - pit;
  const cost = gross + er;
  return { gross, base, ee, er, pit, net, cost, take: ee + er + pit };
}

// Осигурени (НОИ, юли 2026), на минимална заплата (НОИ, юли 2026), на тавана (МТСП, май 2026), хил. души.
export const PEOPLE = { population: 6423, insured: 2930, pensioners: 2000, atMin: 419, atCap: 310 };

const eurRound = (v) => '€' + fmt(v, Math.abs(v) >= 1000 ? 0 : 2);
const eur = eurRound;
const eur2 = (v) => '€' + fmt(v, 2);
const bn = (m) => '€' + fmt(m / 1000, 2) + ' млрд.';
const pct = (v, d = 1) => fmt(v, d) + '%';
const rv = (val, note) => `data-rv="${esc(val)}" data-rn="${esc(note)}"`;

export const GROSS_MAX = 6000;
/** Състояние на калкулатора: заплата, година, месечно или годишно. */
export const calcState = (state) => {
  const s = { gross: MIN[2027], year: 2027, yearly: false, ...(state.ui['taxes-2027'] || {}) };
  s.gross = Math.min(GROSS_MAX, Math.max(MIN[s.year], Number(s.gross) || MIN[s.year]));
  return s;
};

function zone(g, year) {
  const cap = CAP[year];
  if (g > cap) return { above: true, text: `Над тавана: осигуровки се плащат само върху ${eur(cap)}. Всичко отгоре се облага само с 10% данък, затова делът на държавата пада.` };
  if (g === cap) return { above: false, text: 'Точно на тавана. Над тази сума осигуровки не се плащат.' };
  if (g <= MIN[year]) return { above: false, text: `Минималната заплата за ${year} г.` };
  return { above: false, text: 'Под тавана: осигуровки върху цялата заплата.' };
}

/** Всичко, което се сменя при плъзгане: числата, дялът, лентата и легендата. */
export function calcOut(cs) {
  const { gross, year, yearly } = cs;
  const k = yearly ? 12 : 1;
  const per = yearly ? 'на година' : 'на месец';
  const money = yearly ? eurRound : eur2;
  const c = payslip(gross, CAP[year]);
  const otherYear = year === 2027 ? 2026 : 2027;
  const o = payslip(Math.max(gross, MIN[otherYear]), CAP[otherYear]);
  const d = year === 2027 ? c.net - o.net : o.net - c.net;
  const delta = Math.abs(d) < 0.005 ? 'Нетото през 2027 г. е същото.' : `През 2027 г. нетото ${d > 0 ? 'расте' : 'пада'} с ${eur2(Math.abs(d) * k)} ${per}.`;
  const segs = [{ label: 'Нето за човека', rate: 'остава', dest: 'по сметката му', v: c.net, fill: '#FFFFFF' }]
    .concat(RATES.map((r) => ({ label: r.label, rate: `${fmt(r.ee, 2)}% служител + ${fmt(r.er, 2)}% работодател`, dest: r.dest, v: (c.base * (r.ee + r.er)) / 100, fill: r.fill })))
    .concat([{ label: 'Данък върху дохода', rate: '10% от брутото минус осигуровките', dest: 'държавния бюджет', v: c.pit, fill: '#FFE11A' }]);
  const defVal = money(c.cost * k);
  const defNote = `цена на труда ${per} · посочете парче`;
  return `
    <div class="d-stats">
      <div class="d-stat"><span>Работодателят плаща</span><strong class="num">${esc(money(c.cost * k))}</strong></div>
      <div class="d-stat"><span style="color:var(--leaf)">Човекът получава</span><strong class="num">${esc(money(c.net * k))}</strong></div>
      <div class="d-stat is-dark"><span>Към държавата</span><strong class="num">${esc(money(c.take * k))}</strong></div>
    </div>
    <div class="tx-share"><strong class="num">${pct((c.take / c.cost) * 100)}</strong>
      <span>от всяко заработено евро отиват в данъци и осигуровки. От брутото се удържат ${pct(((c.ee + c.pit) / c.gross) * 100)}. ${esc(delta)}</span></div>
    <figure class="tx-fig">
      <div class="bn-scope" data-dv="${esc(defVal)}" data-dn="${esc(defNote)}">
        <div class="bn-read" aria-live="polite"><strong class="bn-read-val num">${esc(defVal)}</strong><span class="bn-read-note">${esc(defNote)}</span></div>
        <div class="tx-strip">${segs.map((s) => {
          const share = (s.v / c.cost) * 100;
          return `<span class="tx-seg" tabindex="0" style="flex:${share.toFixed(3)} 1 0;background:${s.fill}" ${rv(money(s.v * k), `${s.label} · ${pct(share)} → ${s.dest}`)} aria-label="${esc(s.label)}, ${esc(money(s.v * k))}, ${pct(share)}"></span>`;
        }).join('')}</div>
      </div>
      <ul class="tx-legend">${segs.map((s) => `
        <li><span class="tx-swatch" style="background:${s.fill}" aria-hidden="true"></span>
          <span class="tx-leg-name"><strong>${esc(s.label)}</strong><span>${esc(s.rate)} · ${esc(s.dest)}</span></span>
          <strong class="num">${esc(money(s.v * k))}</strong><span class="tx-leg-pct">${pct((s.v / c.cost) * 100)}</span></li>`).join('')}</ul>
    </figure>`;
}

function calcBlock(state) {
  const cs = calcState(state);
  const z = zone(cs.gross, cs.year);
  const presets = [['Минимална', MIN[cs.year]], ['€1 400', 1400], ['На тавана', CAP[cs.year]], ['€4 000', 4000]];
  const names = ['Минимална 2026', 'Минимална 2027', 'Таван 2026', 'Таван 2027'];
  const all = PERSONAS.map((p) => payslip(p.gross, p.cap));
  return `
    <div class="tx-slider">
      <div class="tx-slider-top">
        <label for="tx-gross"><span>БРУТНА ЗАПЛАТА НА МЕСЕЦ</span><strong class="num" data-tx-gross>${esc(eur2(cs.gross))}</strong></label>
        <div class="tx-years" role="group" aria-label="Година">
          ${[2026, 2027].map((y) => `<button type="button" data-action="tx-year" data-year="${y}" aria-pressed="${cs.year === y}">${y}</button>`).join('')}
        </div>
      </div>
      <input id="tx-gross" type="range" data-input="tx-gross" min="${MIN[cs.year]}" max="${GROSS_MAX}" step="10" value="${cs.gross}">
      <div class="tx-ticks"><span>мин. ${eur(MIN[cs.year])}</span><span>таван ${eur(CAP[cs.year])}</span><span>${eur(GROSS_MAX)}</span></div>
      <div class="tx-presets">${presets.map(([l, v]) => `<button type="button" data-action="tx-preset" data-gross="${v}">${esc(l)}</button>`).join('')}</div>
      <p class="tx-zone${z.above ? ' is-above' : ''}" data-tx-zone>${esc(z.text)}</p>
    </div>
    <div class="d-chips tx-period" role="group" aria-label="Период">
      <button type="button" data-action="tx-yearly" data-on="0" aria-pressed="${!cs.yearly}">Месечно</button>
      <button type="button" data-action="tx-yearly" data-on="1" aria-pressed="${cs.yearly}">Годишно</button>
    </div>
    <div id="tx-out" style="display:flex;flex-direction:column;gap:24px">${calcOut(cs)}</div>
    <div class="tx-table-wrap">
      <table class="tx-table">
        <caption class="kicker">Четири заплати, на месец</caption>
        <thead><tr><th scope="col">Заплата</th><th scope="col">Бруто</th><th scope="col">Осиг. служител</th><th scope="col">Данък 10%</th><th scope="col">Нето</th><th scope="col">Осиг. работодател</th><th scope="col">Цена на труда</th><th scope="col">Дял данъци</th></tr></thead>
        <tbody>${all.map((x, i) => `<tr><th scope="row">${names[i]}</th><td>${eur2(x.gross)}</td><td>${eur2(x.ee)}</td><td>${eur2(x.pit)}</td><td><strong>${eur2(x.net)}</strong></td><td>${eur2(x.er)}</td><td>${eur2(x.cost)}</td><td><strong>${pct((x.take / x.cost) * 100)}</strong></td></tr>`).join('')}</tbody>
      </table>
    </div>`;
}

function distBlock() {
  const { insured, atMin, atCap } = PEOPLE;
  const mid = insured - atMin - atCap;
  const groups = [
    { label: 'На минимална заплата', v: atMin, fill: '#FFE11A', ink: '#111111', note: `${eur2(MIN[2026])} бруто днес, ${eur2(MIN[2027])} от 1 януари.` },
    { label: 'Между минималната и тавана', v: mid, fill: '#178A3E', ink: '#FFFFFF', note: 'Повечето хора. Осигуряват се поне на минималния праг за своята професия.' },
    { label: 'На тавана или над него', v: atCap, fill: '#FFFFFF', ink: '#111111', note: `Плащат осигуровки само до тавана: ${eur(CAP[2026])} днес, ${eur(CAP[2027])} от 1 януари.` },
  ];
  const defVal = fmt(insured / 1000, 2) + ' млн.';
  const defNote = 'осигурени · посочете група';
  return `
    <figure class="tx-fig">
      <div class="bn-scope" data-dv="${esc(defVal)}" data-dn="${esc(defNote)}">
        <div class="bn-read" aria-live="polite"><strong class="bn-read-val num">${esc(defVal)}</strong><span class="bn-read-note">${esc(defNote)}</span></div>
        <div class="tx-strip is-tall">${groups.map((g) => {
          const share = (g.v / insured) * 100;
          return `<span class="tx-seg" tabindex="0" style="flex:${share.toFixed(2)} 1 0;background:${g.fill};color:${g.ink}" ${rv(fmt(g.v) + ' хил. души', `${g.label} · ${pct(share, 0)} от осигурените`)} aria-label="${esc(g.label)}, ${fmt(g.v)} хил., ${pct(share, 0)}">${pct(share, 0)}</span>`;
        }).join('')}</div>
      </div>
      <ul class="tx-groups">${groups.map((g) => `
        <li><span class="tx-swatch" style="background:${g.fill}" aria-hidden="true"></span><strong class="num">${fmt(g.v)} хил.</strong>
          <span class="tx-group-name">${esc(g.label)}</span><span>${esc(g.note)}</span></li>`).join('')}</ul>
    </figure>`;
}

const ICONS = {
  remember: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  warning: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01" stroke-linecap="round"/>',
  technical: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.5 2.5M16.5 16.5 19 19M5 19l2.5-2.5M16.5 7.5 19 5" fill="none" stroke-linecap="round"/>',
  tip: '<path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/><path d="M9 19h6M10 22h4" fill="none" stroke-linecap="round"/>',
};
const LABELS = { remember: 'ЗАПОМНЕТЕ', warning: 'ВНИМАНИЕ', technical: 'ТЕХНИЧЕСКО', tip: 'СЪВЕТ' };
/** Каре с икона: „Запомнете“, „Внимание“, „Техническо“ или „Съвет“. */
export function box(kind, title, text) {
  return `<div class="d-box"><div class="d-box-icon"><svg width="52" height="52" viewBox="0 0 24 24" fill="#FFE11A" stroke="#111111" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${ICONS[kind]}</svg>${LABELS[kind]}</div>
    <div class="d-box-text"><strong>${title}</strong><p>${text}</p></div></div>`;
}

const chapter = (n, id, title, inner, white = false) => `
  <section id="${id}" class="d-chapter${white ? ' is-white' : ''}">
    <div class="wrap-d">
      <div class="d-ch-head"><div class="d-ch-num" aria-hidden="true">${n}</div><div><span class="d-ch-kicker">Глава ${n}</span><h2>${title}</h2></div></div>
      ${inner}
    </div>
  </section>`;

// По години, 2015–2027. До 2025 г. в лева, превалутирани по фиксирания курс.
export const YRS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027];
const lv = (xs) => xs.map((v) => (v == null ? null : v / EUR));
// МРЗ: ПМС за всяка година; 2026 — €620,20; 2027 — проектобюджет.
export const MIN_BY_YEAR = lv([360, 420, 460, 510, 560, 610, 650, 710, 780, 933, 1077]).concat([MIN[2026], MIN[2027]]);
// Максимален осигурителен доход: ЗБДОО за всяка година (2022 — от 1 април; 2026 — от 1 август).
export const CAP_BY_YEAR = lv([2600, 2600, 2600, 2600, 3000, 3000, 3000, 3400, 3400, 3750, 4130]).concat([CAP[2026], CAP[2027]]);

function history() {
  const pad = (xs, plan) => xs.concat([null, plan == null ? null : plan]);
  // Ставките 13,78% / 18,92% важат от 2018 г.; преди това пенсионната вноска е по-ниска.
  const fromRates = (f) => YRS.map((y, i) => (y < 2018 ? null : f(payslip(MIN_BY_YEAR[i], CAP_BY_YEAR[i]))));
  const rows = [
    { label: 'Минимална заплата, бруто', src: 'Министерски съвет; 2027 — проектобюджет', values: MIN_BY_YEAR, show: eur2 },
    { label: 'Нето на минимална заплата', src: 'изчислено, при ставките от 2018 г.', values: fromRates((x) => x.net), show: eur2 },
    { label: 'Данъци и осигуровки на минимална заплата', src: 'изчислено, на месец', values: fromRates((x) => x.take), show: eur2 },
    { label: 'Таван на осигуровките', src: 'ЗБДОО; 2027 — проектобюджет', values: CAP_BY_YEAR, show: eur2 },
    { label: 'Таванът е … минимални заплати', src: 'таван ÷ минимална заплата', values: YRS.map((y, i) => CAP_BY_YEAR[i] / MIN_BY_YEAR[i]), show: (v) => fmt(v, 1) + '×' },
    { label: 'Данък върху доходите на хората', src: 'Евростат gov_10a_taxag; 2027 — МФ', values: pad(T.pit, 5204.6), show: bn },
    { label: 'Осигуровки', src: 'Евростат gov_10a_taxag; 2027 — МФ', values: pad(T.social, 12982.9), show: bn },
    { label: 'ДДС', src: 'Евростат gov_10a_taxag', values: pad(T.vat, null), show: bn },
    { label: 'Всички данъци и осигуровки', src: 'Евростат gov_10a_taxag', values: pad(T.total, null), show: bn },
    { label: 'Данъци и осигуровки, % от БВП', src: 'Евростат gov_10a_taxag', values: pad(T.pct, null), show: (v) => pct(v) },
  ];
  return rows.map((r) => metricRow({ ...r, years: YRS })).join('');
}

export default {
  id: 'taxes-2027',
  bleed: true,
  docTitle: 'Данъци for dummies',
  render(state) {
    const minNow = payslip(MIN[2026], CAP[2026]);
    const above26 = payslip(4000, CAP[2026]);
    const above27 = payslip(4000, CAP[2027]);
    const fromWork = 12982.9 + 5204.6;
    const vatShare = ((minNow.take + minNow.net / 6) / minNow.cost) * 100;
    const people = bars([
      { label: 'Население', value: PEOPLE.population, show: fmt(PEOPLE.population / 1000, 2) + ' млн.' },
      { label: 'Осигурени, плащат осигуровки и данък', value: PEOPLE.insured, show: fmt(PEOPLE.insured / 1000, 2) + ' млн.' },
      { label: 'Пенсионери, пенсията не се облага', value: PEOPLE.pensioners, show: '≈' + fmt(PEOPLE.pensioners / 1000, 1) + ' млн.' },
    ], { caption: 'НСИ, население 2025; НОИ, осигурени юли 2026; пенсионери — приблизително.' });
    const revenue = bars([
      { label: 'ДДС, акцизи и мита', value: 19443.6, show: bn(19443.6) },
      { label: 'Осигуровки (от заплатите)', value: 12982.9, show: bn(12982.9) },
      { label: 'Такси, продажби, дивиденти', value: 6686.2, show: bn(6686.2) },
      { label: 'Данък върху доходите на хората', value: 5204.6, show: bn(5204.6) },
      { label: 'Данък върху печалбата на фирмите', value: 4791.8, show: bn(4791.8) },
      { label: 'Европейски пари за инвестиции', value: 1655.0, show: bn(1655.0) },
    ], { caption: 'Проектобюджет 2027, сектор „Държавно управление“, ЕСС 2010.' });
    const spending = bars([
      ['Пенсии, помощи и обезщетения', 17665.0], ['Заплати и осигуровки в държавния сектор', 15518.6], ['Ток, горива, консумативи и услуги', 6874.4],
      ['Инвестиции', 5692.5], ['Лекари, болници и лекарства', 4388.8], ['Субсидии', 2333.6], ['Други текущи плащания', 2287.3],
      ['Лихви по дълга', 1577.3], ['Други капиталови разходи', 422.5],
    ].map(([label, value]) => ({ label, value, show: bn(value) })), { caption: 'Проектобюджет 2027, табл. II-5.' });

    return `
    ${bigTitle({ question: 'Чудите се колко от заплатата ви взима държавата?', word: 'Данъци' })}
    <section class="d-intro">
      <div class="wrap-d">
        <p class="d-slogan">Наръчник за тези, които плащат сметката!</p>
        <p class="d-lead">Плъзнете заплатата си и вижте накъде отива всяко евро, преди и след 1 януари 2027 г. После: кой плаща, колко се събира и къде отиват парите.</p>
        <nav class="d-pills" aria-label="Глави">
          <a class="d-pill" href="#/taxes-2027" data-action="tx-jump" data-to="glava-1">1 · Колко струва заплатата</a>
          <a class="d-pill" href="#/taxes-2027" data-action="tx-jump" data-to="glava-2">2 · Кой плаща</a>
          <a class="d-pill" href="#/taxes-2027" data-action="tx-jump" data-to="glava-3">3 · Колко се събира</a>
          <a class="d-pill" href="#/taxes-2027" data-action="tx-jump" data-to="glava-4">4 · По години</a>
          <a class="d-pill is-light" href="#/taxes-2027" data-action="tx-jump" data-to="pishtov">Пищов</a>
        </nav>
      </div>
    </section>
    <div class="d-rule"></div>

    ${chapter(1, 'glava-1', 'Колко струва заплатата', `
      <p class="d-body">Плъзнете заплатата. Лентата е <b>всичко, което работодателят харчи</b> за вас. Бялото остава за вас, останалото отива в държавата и фондовете. Посочете парче, за да видите сумата.</p>
      ${calcBlock(state)}
      ${box('remember', `До тавана всеки дава един и същ дял: ${pct((minNow.take / minNow.cost) * 100)}.`, `И на минимална заплата, и на ${eur(CAP[2027])}. Ставките не се променят през 2027 г. Вдигат се само минималната заплата (${eur2(MIN[2026])} → ${eur(MIN[2027])}) и таванът (${eur(CAP[2026])} → ${eur(CAP[2027])}).`)}
      ${box('warning', 'Над тавана нетото пада.', `С €4 000 бруто ще получавате с ${eur2(above26.net - above27.net)} по-малко на месец, а работодателят ще плаща с ${eur2(above27.er - above26.er)} повече.`)}
      ${box('tip', 'После идва и ДДС-то.', `Ако човек на минимална заплата похарчи цялото си нето за стоки с 20% ДДС, общо към държавата отиват ${pct(vatShare, 0)} от цената на труда му.`)}
    `)}

    ${chapter(2, 'glava-2', 'Кой плаща', `
      <p class="d-body">От 6,4 млн. души <b>${fmt(PEOPLE.insured / 1000, 2)} млн. се осигуряват</b>. Пенсиите не се облагат, затова около 2 млн. пенсионери не плащат данък върху дохода. ДДС и акцизи плащат всички.</p>
      ${people}
      <p class="d-body">Три от всеки четирима осигурени са между минималната заплата и тавана. Всеки седми е на минимална.</p>
      ${distBlock()}
      ${box('technical', 'Откъде са тези числа?', 'НОИ не публикува пълно разпределение по доход. Средната група е разликата. Броят на тавана е от май 2026 г., когато таванът беше €2 111,64. МТСП дава около 460 хил. души на минимална заплата.')}
    `, true)}

    ${chapter(3, 'glava-3', 'Колко се събира и къде отива', `
      <p class="d-body">През 2027 г. държавата ще събере <b>${bn(B2027.revenue)}</b>. От заплатите идват ${live({ text: bn(fromWork), tip: `Осигуровки ${bn(12982.9)} и данък върху доходите на хората ${bn(5204.6)}: ${pct((fromWork / B2027.revenue) * 100, 0)} от всички приходи.` })}. Най-голямото перо е ДДС-то от магазина.</p>
      ${revenue}
      <ul class="tx-flows">
        <li><span class="kicker">Пенсия, 14,8%</span><strong>НОИ</strong><span>Плаща пенсиите на днешните пенсионери.</span></li>
        <li><span class="kicker">Втора пенсия, 5%</span><strong>Личната сметка</strong><span>В УПФ. Парите са ваши и се наследяват.</span></li>
        <li><span class="kicker">Здраве, 8%</span><strong>НЗОК</strong><span>Лекари, болници, лекарства.</span></li>
        <li><span class="kicker">Данък, 10%</span><strong>Бюджетът</strong><span>Общата каса: заплати, пътища, отбрана.</span></li>
      </ul>
      <p class="d-body">Харчат се ${bn(B2027.spending)}. Пенсии, помощи и обезщетения струват €17,67 млрд., а всички осигуровки носят €12,98 млрд. Разликата се плаща от данъците.</p>
      ${spending}
      ${box('tip', 'Втората пенсия не е данък.', '5% от осигуровките отиват на ваша лична сметка в универсален пенсионен фонд и се наследяват. Проверете я в сайта на фонда си.')}
      <div class="d-glossary"><span>РЕЧНИК ЗА ЧАЙНИЦИ</span><dl>
        <div><dt>Бруто</dt><dd>заплатата в договора, преди удръжките.</dd></div>
        <div><dt>Нето</dt><dd>това, което идва по сметката.</dd></div>
        <div><dt>Цена на труда</dt><dd>брутото плюс осигуровките, които плаща работодателят.</dd></div>
        <div><dt>Таван</dt><dd>най-високата заплата, върху която се плащат осигуровки.</dd></div>
        <div><dt>УПФ</dt><dd>универсален пенсионен фонд, втората пенсия на ваша лична сметка.</dd></div>
      </dl></div>
    `)}

    ${chapter(4, 'glava-4', 'По години', `
      <p class="d-body">Всеки показател от 2015 г. насам. Кликнете ред, за да видите всички години. 2027 г. е по проектобюджета. Още показатели има в <a href="#/spravochnik?tema=pari">справочника</a>.</p>
      <div class="tx-history ref-list">${history()}</div>
    `, true)}

    <section id="pishtov" class="d-cheat">
      <div class="wrap-d">
        <h2>Пищов</h2>
        <ol>
          <li>Данъкът върху дохода е 10%, след осигуровките.</li>
          <li>Служителят дава ${fmt(EE, 2)}% осигуровки, работодателят ${fmt(ER, 2)}%.</li>
          <li>Минималната заплата става ${eur(MIN[2027])}, таванът ${eur(CAP[2027])}.</li>
          <li>До тавана държавата взима ${pct((minNow.take / minNow.cost) * 100)} от цената на труда.</li>
          <li>Осигуровките не стигат за пенсиите: разликата идва от данъците.</li>
        </ol>
        <div id="tx-src" class="refs">
          <strong class="kicker" style="color:var(--sun)">Източници и допускания</strong>
          <ol>
            <li>Министерство на финансите, законопроект за бюджет 2027 и мотиви, табл. II-5, 6.11.2026 г.: МРЗ €660, максимален осигурителен доход €2 400.</li>
            <li>НОИ: 2,93 млн. осигурени и 419 хил. работещи на минимална заплата, юли 2026 г. МТСП дава около 460 хил.</li>
            <li>МТСП, парламентарен контрол: 310 340 осигурени на максималния доход, май 2026 г.</li>
            <li>КСО, ЗБДОО и ЗДДФЛ: ставки за 2026 г.; максималният доход е €2 300 от 1.08.2026 г.</li>
          </ol>
          <p>Сметките са за служител по трудов договор, роден след 1959 г., без облекчения за деца, с вноска за трудова злополука 0,4%.</p>
        </div>
      </div>
    </section>`;
  },
  actions: {
    'tx-year': (el, { state, update }) => {
      const cs = calcState(state);
      const year = Number(el.dataset.year);
      update({ ui: { ...state.ui, 'taxes-2027': { ...cs, year, gross: cs.gross === MIN[cs.year] ? MIN[year] : cs.gross } } });
    },
    'tx-preset': (el, { state, update }) => update({ ui: { ...state.ui, 'taxes-2027': { ...calcState(state), gross: Number(el.dataset.gross) } } }),
    'tx-yearly': (el, { state, update }) => update({ ui: { ...state.ui, 'taxes-2027': { ...calcState(state), yearly: el.dataset.on === '1' } } }),
    'tx-jump': (el) => document.getElementById(el.dataset.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  },
  inputs: {
    // При плъзгане сменя само числата, без да прерисува плъзгача.
    'tx-gross': (el, { state }) => {
      const cs = { ...calcState(state), gross: Number(el.value) };
      state.ui['taxes-2027'] = cs;
      const root = el.closest('main');
      root.querySelector('[data-tx-gross]').textContent = eur2(cs.gross);
      const z = zone(cs.gross, cs.year);
      const zEl = root.querySelector('[data-tx-zone]');
      zEl.textContent = z.text;
      zEl.classList.toggle('is-above', z.above);
      root.querySelector('#tx-out').innerHTML = calcOut(cs);
    },
  },
};
