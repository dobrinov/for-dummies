// Анализ: Данъци 2026 срещу 2027 — четири заплати, кой плаща и къде отиват парите.
import './taxes2027.css';
import { fmt, esc, EUR } from '../lib/format.js';
import { bars, live, metricRow } from '../lib/bn.js';
import { B2027 } from './budget2027.js';
import { T } from './taxes.js';

// Осигуровки за служител, роден след 1959 г., III категория труд, % от осигурителния доход.
// КСО и ЗБДОО; ставките за 2027 г. не се променят. Трудова злополука — най-ниската група, 0,4%.
export const RATES = [
  { label: 'Пенсия, първи стълб', ee: 6.58, er: 8.22, dest: 'НОИ, фонд „Пенсии“', fill: '#0F1B2D' },
  { label: 'Втора пенсия', ee: 2.2, er: 2.8, dest: 'личната сметка в УПФ', fill: '#2A3A55' },
  { label: 'Здраве', ee: 3.2, er: 4.8, dest: 'НЗОК', fill: '#45556F' },
  { label: 'Болнични, майчинство, безработица, злополука', ee: 1.8, er: 3.1, dest: 'НОИ', fill: '#61708A' },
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
const ui = (state) => ({ sel: 1, year: false, ...(state.ui['taxes-2027'] || {}) });
const rv = (val, note) => `data-rv="${esc(val)}" data-rn="${esc(note)}"`;

function personaBlock(state) {
  const { sel, year } = ui(state);
  const k = year ? 12 : 1;
  const per = year ? 'на година' : 'на месец';
  const eur = year ? eurRound : eur2;
  const all = PERSONAS.map((p) => payslip(p.gross, p.cap));
  const p = PERSONAS[sel];
  const c = all[sel];
  const other = all[p.pair];
  const isNew = sel % 2 === 1;
  const [before, after] = isNew ? [other, c] : [c, other];

  const segs = [{ label: 'Нето за човека', rate: 'остава', dest: 'по сметката му', v: c.net, fill: '#E5E7EB' }]
    .concat(RATES.map((r) => ({ label: r.label, rate: `${fmt(r.ee, 2)}% служител + ${fmt(r.er, 2)}% работодател`, dest: r.dest, v: (c.base * (r.ee + r.er)) / 100, fill: r.fill })))
    .concat([{ label: 'Данък върху дохода', rate: '10% от брутото минус осигуровките', dest: 'държавния бюджет', v: c.pit, fill: '#98A3B6' }]);

  const tabs = PERSONAS.map((x, i) => `
    <button type="button" role="tab" class="tx-persona" data-action="tx-persona" data-i="${i}" aria-selected="${i === sel}">
      <span class="tx-persona-tag">${esc(x.tag)}</span>
      <strong class="num">${esc(eur2(x.gross))}</strong>
      <span>бруто, ${esc(x.when)}</span>
    </button>`).join('');

  const defVal = eur(c.cost * k);
  const defNote = `цена на труда ${per} · посочете парче`;
  const strip = segs.map((s) => {
    const share = (s.v / c.cost) * 100;
    return `<span class="tx-seg${s.fill === '#E5E7EB' ? ' is-net' : ''}" tabindex="0" style="flex:${share.toFixed(3)} 1 0;background:${s.fill}"
      ${rv(eur(s.v * k), `${s.label} · ${pct(share)} → ${s.dest}`)} aria-label="${esc(s.label)}, ${esc(eur(s.v * k))}, ${pct(share)}"></span>`;
  }).join('');

  const legend = segs.map((s) => `
    <li><span class="tx-swatch${s.fill === '#E5E7EB' ? ' is-net' : ''}" style="background:${s.fill}" aria-hidden="true"></span>
      <span class="tx-leg-name"><strong>${esc(s.label)}</strong><span>${esc(s.rate)} · ${esc(s.dest)}</span></span>
      <strong class="num">${esc(eur(s.v * k))}</strong><span class="tx-leg-pct">${pct((s.v / c.cost) * 100)}</span></li>`).join('');

  const names = ['Минимална 2026', 'Минимална 2027', 'Таван 2026', 'Таван 2027'];
  const rows = all.map((x, i) => `<tr${i === sel ? ' class="is-sel"' : ''}><th scope="row">${names[i]}</th>
    <td>${eur(x.gross)}</td><td>${eur(x.ee)}</td><td>${eur(x.pit)}</td><td><strong>${eur(x.net)}</strong></td><td>${eur(x.er)}</td><td>${eur(x.cost)}</td><td><strong>${pct((x.take / x.cost) * 100)}</strong></td></tr>`).join('');

  return `
    <div class="tx-tabs" role="tablist" aria-label="Заплата">${tabs}</div>
    <div class="chips tx-period" aria-label="Период">
      <button type="button" data-action="tx-year" data-year="0" aria-pressed="${!year}">Месечно</button>
      <button type="button" data-action="tx-year" data-year="1" aria-pressed="${year}">Годишно</button>
    </div>
    <div class="tx-sum">
      <div><span>Работодателят плаща</span><strong class="num">${esc(eur(c.cost * k))}</strong><span>бруто ${esc(eur(c.gross * k))} + ${esc(eur(c.er * k))} осигуровки</span></div>
      <div><span>Човекът получава</span><strong class="num">${esc(eur(c.net * k))}</strong><span>нето по сметката</span></div>
      <div><span>Към държавата и фондовете</span><strong class="num">${esc(eur(c.take * k))}</strong><span>от цената на труда</span></div>
      <div><span>Промяна 2026 → 2027</span><strong class="num">+${esc(eur((after.net - before.net) * k))}</strong><span>повече нето; към държавата +${esc(eur((after.take - before.take) * k))}</span></div>
      <div class="is-share"><span>От всяко заработено евро</span><strong class="num">${pct((c.take / c.cost) * 100)}</strong><span>отиват в данъци и осигуровки; ${pct(((c.ee + c.pit) / c.gross) * 100)} от брутото се удържат</span></div>
    </div>
    <figure class="tx-fig">
      <div class="bn-scope" data-dv="${esc(defVal)}" data-dn="${esc(defNote)}">
        <div class="bn-read" aria-live="polite"><strong class="bn-read-val num">${esc(defVal)}</strong><span class="bn-read-note">${esc(defNote)}</span></div>
        <div class="tx-strip">${strip}</div>
      </div>
      <ul class="tx-legend">${legend}</ul>
    </figure>
    <div class="tx-table-wrap">
      <table class="tx-table">
        <caption class="kicker">И четиримата наведнъж, на месец</caption>
        <thead><tr><th scope="col">Човек</th><th scope="col">Бруто</th><th scope="col">Осиг. служител</th><th scope="col">Данък 10%</th><th scope="col">Нето</th><th scope="col">Осиг. работодател</th><th scope="col">Цена на труда</th><th scope="col">Дял данъци</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function distBlock() {
  const { insured, atMin, atCap } = PEOPLE;
  const mid = insured - atMin - atCap;
  const groups = [
    { label: 'На минимална заплата', v: atMin, fill: '#98A3B6', ink: '#0F1B2D', note: `${eur2(MIN[2026])} бруто днес, ${eur2(MIN[2027])} от 1 януари.` },
    { label: 'Между минималната и тавана', v: mid, fill: '#45556F', ink: '#fff', note: 'Повечето хора. Осигуряват се поне на минималния праг за своята професия.' },
    { label: 'На тавана или над него', v: atCap, fill: '#0F1B2D', ink: '#fff', note: `Плащат осигуровки само до тавана: ${eur(CAP[2026])} днес, ${eur(CAP[2027])} от 1 януари.` },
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
      <figcaption class="bn-src">НОИ не публикува пълно разпределение по доход. Средната група е разликата. Броят на тавана е за май 2026 г., когато таванът беше €2 111,64. <a href="#tx-src">[2]</a> <a href="#tx-src">[3]</a></figcaption>
    </figure>`;
}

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
  docTitle: 'Данъци: колко плащаме и къде отиват',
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
    ], { caption: 'НСИ, население 2025; НОИ, осигурени юли 2026; пенсионери — приблизително. <a href="#tx-src">[2]</a>' });
    const revenue = bars([
      { label: 'ДДС, акцизи и мита', value: 19443.6, show: bn(19443.6) },
      { label: 'Осигуровки (от заплатите)', value: 12982.9, show: bn(12982.9) },
      { label: 'Такси, продажби, дивиденти', value: 6686.2, show: bn(6686.2) },
      { label: 'Данък върху доходите на хората', value: 5204.6, show: bn(5204.6) },
      { label: 'Данък върху печалбата на фирмите', value: 4791.8, show: bn(4791.8) },
      { label: 'Европейски пари за инвестиции', value: 1655.0, show: bn(1655.0) },
    ], { caption: 'Проектобюджет 2027, сектор „Държавно управление“, ЕСС 2010. <a href="#tx-src">[1]</a>' });
    const spending = bars([
      ['Пенсии, помощи и обезщетения', 17665.0], ['Заплати и осигуровки в държавния сектор', 15518.6], ['Ток, горива, консумативи и услуги', 6874.4],
      ['Инвестиции', 5692.5], ['Лекари, болници и лекарства', 4388.8], ['Субсидии', 2333.6], ['Други текущи плащания', 2287.3],
      ['Лихви по дълга', 1577.3], ['Други капиталови разходи', 422.5],
    ].map(([label, value]) => ({ label, value, show: bn(value) })), { caption: 'Проектобюджет 2027, табл. II-5. <a href="#tx-src">[1]</a>' });

    return `
    <article class="article">
      <p class="kicker">Данъци · 2026 срещу 2027</p>
      <h1>Колко данъци плащаме и къде отиват</h1>
      <p class="lead">Четири заплати преди и след 1 януари 2027 г. Ставките остават същите. Вдигат се минималната заплата и таванът на осигуровките.</p>

      <div class="keynums">
        <div><strong class="num">2,93 млн.</strong><span>осигурени</span></div>
        <div><strong class="num">419 хил.</strong><span>на минимална заплата</span></div>
        <div><strong class="num">310 хил.</strong><span>на тавана</span></div>
      </div>

      <h2>Четири заплати</h2>
      <p class="body">Изберете човек. Лентата е всичко, което работодателят харчи за него. Посочете парче, за да видите сумата и къде отива.</p>
      ${personaBlock(state)}

      <p class="body">До тавана държавата взима ${live({ text: pct((minNow.take / minNow.cost) * 100), tip: 'Осигуровки на служителя и работодателя плюс 10% данък, като дял от брутото плюс осигуровките на работодателя. Еднакво за всяка заплата до тавана.' })} от цената на всяка заплата, малка или голяма. Над тавана делът пада, защото осигуровки не се плащат.
        Който взима €4 000 бруто, плаща осигуровки върху €2 400 вместо върху €2 300: нетото му пада с ${live({ text: eur2(above26.net - above27.net), tip: `Нето ${eur2(above26.net)} през 2026 г., ${eur2(above27.net)} през 2027 г. Работодателят плаща с ${eur2(above27.er - above26.er)} повече.` })} на месец.</p>
      <p class="body">После идва ДДС-то. Ако човек на минимална заплата похарчи цялото си нето за стоки с 20% ДДС, общо към държавата отиват ${live({ text: pct(vatShare, 0), tip: `${eur2(minNow.take)} осигуровки и данък плюс ${eur2(minNow.net / 6)} ДДС от ${eur2(minNow.cost)} цена на труда.` })} от цената на труда му.</p>

      <h2>Кой плаща</h2>
      <p class="body">От 6,4 млн. души ${fmt(PEOPLE.insured / 1000, 2)} млн. се осигуряват. Пенсиите не се облагат, затова около 2 млн. пенсионери не плащат данък върху дохода. ДДС и акцизи плащат всички.</p>
      ${people}
      <p class="body">Три от всеки четирима осигурени са между минималната заплата и тавана. Всеки седми е на минимална.</p>
      ${distBlock()}

      <h2>Колко се събира</h2>
      <p class="body">През 2027 г. държавата ще събере ${bn(B2027.revenue)}. От заплатите идват ${live({ text: bn(fromWork), tip: `Осигуровки ${bn(12982.9)} и данък върху доходите на хората ${bn(5204.6)}: ${pct((fromWork / B2027.revenue) * 100, 0)} от всички приходи.` })}. Най-голямото перо обаче е ДДС-то, което плащаме в магазина.</p>
      ${revenue}

      <h2>Къде отиват</h2>
      <p class="body">Пенсионните осигуровки отиват в НОИ, здравните в НЗОК, а данъкът върху дохода в общия бюджет. Втората пенсия не е на държавата: тя е на личната сметка на човека в универсален пенсионен фонд.</p>
      <ul class="tx-flows">
        <li><span class="kicker">Пенсия, 14,8%</span><strong>НОИ</strong><span>Плаща пенсиите на днешните пенсионери.</span></li>
        <li><span class="kicker">Втора пенсия, 5%</span><strong>Личната сметка</strong><span>В УПФ. Парите са ваши и се наследяват.</span></li>
        <li><span class="kicker">Здраве, 8%</span><strong>НЗОК</strong><span>Лекари, болници, лекарства.</span></li>
        <li><span class="kicker">Данък, 10%</span><strong>Бюджетът</strong><span>Общата каса: заплати, пътища, отбрана.</span></li>
      </ul>
      <p class="body">Харчат се ${bn(B2027.spending)}. Пенсии, помощи и обезщетения струват €17,67 млрд., а всички осигуровки носят €12,98 млрд. Разликата се плаща от данъците.</p>
      ${spending}
      <p class="body">Данъчните приходи по години са в раздел <a href="#/taxes">„Данъци“</a>, а целият бюджет — в <a href="#/budget-2027">„Бюджет 2027: къде отиват парите“</a>.</p>

      <h2>По години</h2>
      <p class="body">Всеки показател от 2015 г. насам. Кликнете ред, за да видите всички години. 2027 г. е по проектобюджета.</p>
      <div class="tx-history">${history()}</div>

      <section id="tx-src" class="refs" aria-labelledby="tx-src-h">
        <h2 id="tx-src-h" class="kicker">Източници и допускания</h2>
        <ol>
          <li>Министерство на финансите, законопроект за бюджет 2027 и мотиви, табл. II-5, 6.11.2026 г.: МРЗ €660, максимален осигурителен доход €2 400.</li>
          <li>НОИ: 2,93 млн. осигурени и 419 хил. работещи на минимална заплата, юли 2026 г. МТСП дава около 460 хил.</li>
          <li>МТСП, парламентарен контрол: 310 340 осигурени на максималния доход, май 2026 г.</li>
          <li>КСО, ЗБДОО и ЗДДФЛ: ставки за 2026 г.; максималният доход е €2 300 от 1.08.2026 г.</li>
        </ol>
        <p>Изчисленията са за служител по трудов договор, роден след 1959 г., без облекчения за деца, с вноска за трудова злополука 0,4%.</p>
      </section>
    </article>`;
  },
  actions: {
    'tx-persona': (el, { state, update }) => update({ ui: { ...state.ui, 'taxes-2027': { ...ui(state), sel: Number(el.dataset.i) } } }),
    'tx-year': (el, { state, update }) => update({ ui: { ...state.ui, 'taxes-2027': { ...ui(state), year: el.dataset.year === '1' } } }),
  },
};
