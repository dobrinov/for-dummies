// „Данъци for dummies“, частта за фирмите: собственик на ЕООД, с ДДС или без, и сравнение със заплата.
//
// Допускания (виж и „Източници“ в наръчника):
// • Собственикът работи във фирмата и се осигурява като самоосигуряващ се на минималния доход:
//   пенсия 14,8% + втора пенсия 5% + здраве 8% = 27,8% (без болнични и майчинство). Ставките са от 2018 г.;
//   минималният доход е равен на минималната заплата (2026 — €620,20, 2027 — €660).
// • Печалбата се изплаща като дивидент: 10% данък печалба, после 5% данък дивидент.
// • Разходите са покупки от доставчици, регистрирани по ДДС (20% ДДС вътре в сумата).
// • Регистрацията по ДДС е задължителна над прага за оборот без ДДС за 12 месеца.
//
// Модулът ползва стойности от taxes2027.js само при извикване (двата модула се внасят взаимно).
import { fmt, esc, EUR } from '../lib/format.js';
import { FLOAT } from '../lib/bn.js';
import { MIN, CAP, payslip, YRS, MIN_BY_YEAR, CAP_BY_YEAR, eur, eur2, pct, tt } from './taxes2027.js';

export const CIT = 0.10; // данък печалба, от 2007 г.
export const DIV = 0.05; // данък дивидент, от 2008 г.; проектобюджет 2027 — без промяна
export const VAT = 0.20; // ДДС, от 1999 г.
export const SELF = 0.278; // осигуровки на самоосигуряващ се, от 2018 г.
// Праг за задължителна регистрация по ДДС, € оборот за 12 месеца.
// 50 000 лв. до 2022 г.; 100 000 лв. от 2023 г. (166 000 лв. само януари–март 2025 г.); €51 130 през 2026 г.; €60 000 по проектобюджета за 2027 г.
export const VAT_TH = { 2026: 51130, 2027: 60000 };
export const vatThByYear = (years) => years.map((y) => (y <= 2022 ? 50000 / EUR : y <= 2025 ? 100000 / EUR : VAT_TH[y]));

export const REV_MIN = 5000;
export const REV_MAX = 200000;

/** Състояние на калкулатора за фирма. */
export function bizState(state) {
  const s = { year: 2027, rev: 40000, costs: 20, clients: 'firms', vat: false, ...(state.ui['taxes-biz'] || {}) };
  s.rev = Math.min(REV_MAX, Math.max(REV_MIN, Number(s.rev) || 40000));
  s.costs = Math.min(80, Math.max(0, Number(s.costs) || 0));
  return s;
}

/** Годишни суми за собственик на ЕООД. ins: осигуровките на собственика за година. */
export function bizCalc({ year, rev, costs, clients, vat }, ins = 12 * MIN[year] * SELF) {
  const forced = rev > VAT_TH[year];
  const reg = forced || vat;
  const c = costs / 100;
  const supNet = (c * rev * 5) / 6; // доставчиците без ДДС
  const supVat = (c * rev) / 6; // ДДС в покупките
  let pay;
  let vatToState;
  let profit;
  if (!reg) { pay = rev; vatToState = supVat; profit = rev - c * rev; }
  else if (clients === 'firms') { pay = rev; vatToState = 0; profit = rev - supNet; }
  else { pay = rev * (1 + VAT); vatToState = rev * VAT; profit = rev - supNet; }
  const cit = Math.max(0, profit) * CIT;
  const div = Math.max(0, profit - cit) * DIV;
  const you = profit - cit - div - ins;
  const earned = pay - supNet; // клиентите плащат минус доставчиците: заработеното
  const take = vatToState + cit + div + ins;
  return { year, rev, forced, reg, clients, pay, supNet, supVat, vatToState, profit, cit, div, ins, you, earned, take, share: earned > 0 ? (take / earned) * 100 : 0 };
}

/** Каква бруто заплата има същата цена на труда (на месец), при даден таван. */
export function grossForCost(cost, cap, er = 18.92) {
  const k = 1 + er / 100;
  return cost <= cap * k ? cost / k : cost - (cap * er) / 100;
}

/** Ако заработеното беше заплата: дял за държавата и нето на година. */
export function asSalary(earnedYear, year, cap = CAP[year]) {
  const g = grossForCost(earnedYear / 12, cap);
  const p = payslip(g, cap);
  return { gross: g, share: (p.take / p.cost) * 100, net: p.net * 12, take: p.take * 12 };
}

function vatNote(bs) {
  const th = VAT_TH[bs.year];
  if (bs.rev > th) return { forced: true, text: `Над ${eur(th)} оборот за година регистрацията по ДДС е задължителна${bs.year === 2027 ? ' (през 2026 г. прагът е €51 130)' : ''}.` };
  return { forced: false, text: `До ${eur(th)} оборот регистрацията по ДДС е по желание.` };
}

/** Бутоните за ДДС и клиенти; прерисуват се при плъзгане, защото прагът може да задължи регистрация. */
export function bizToggles(bs) {
  const n = vatNote(bs);
  const reg = n.forced || bs.vat;
  return `
    <div class="tx-biz-row">
      <span class="tx-biz-lab">Регистрирана по ДДС</span>
      <div class="d-chips" role="group" aria-label="ДДС">
        <button type="button" data-action="biz-vat" data-on="0" aria-pressed="${!reg}"${n.forced ? ' disabled' : ''}>Не</button>
        <button type="button" data-action="biz-vat" data-on="1" aria-pressed="${reg}">Да</button>
      </div>
    </div>
    <div class="tx-biz-row"${reg ? '' : ' hidden'}>
      <span class="tx-biz-lab">Клиентите са</span>
      <div class="d-chips" role="group" aria-label="Клиенти">
        <button type="button" data-action="biz-clients" data-v="firms" aria-pressed="${bs.clients === 'firms'}">Фирми</button>
        <button type="button" data-action="biz-clients" data-v="people" aria-pressed="${bs.clients === 'people'}">Хора</button>
      </div>
    </div>
    <p class="tx-zone${n.forced ? ' is-above' : ''}">${esc(n.text)}</p>`;
}

/** Резултатът: числа, лента и легенда. */
export function bizOut(bs) {
  const r = bizCalc(bs);
  const sal = asSalary(r.earned, bs.year);
  const segs = [
    { label: 'Остава за вас', v: Math.max(0, r.you), fill: '#FFFFFF', note: 'като дивидент, след всички данъци и осигуровки', to: 'по сметката ви' },
    { label: 'Вашите осигуровки', v: r.ins, fill: '#111111', note: `27,8% от ${eur2(MIN[bs.year])} на месец: пенсия, втора пенсия, здраве`, to: 'НОИ, УПФ и НЗОК' },
    { label: 'Данък печалба', v: r.cit, fill: '#178A3E', note: '10% от печалбата', to: 'държавния бюджет' },
    { label: 'Данък дивидент', v: r.div, fill: '#1E9C8C', note: '5% от изплатената печалба', to: 'държавния бюджет' },
    { label: r.reg ? 'ДДС' : 'ДДС в покупките', v: r.vatToState, fill: '#FFE11A', note: r.reg ? '20% върху цената; плаща го клиентът, но минава през вас' : 'не сте регистрирани и не си го връщате', to: 'държавния бюджет' },
    { label: 'Доставчици', v: r.supNet, fill: '#CFCBB8', note: 'разходите ви без ДДС', to: 'други фирми' },
  ].filter((s) => s.v > 0.5);
  const diff = r.you - sal.net;
  const low = r.you < 0;
  return `
    <div class="d-stats">
      <div class="d-stat"><span>Клиентите плащат, на година</span><strong class="num">${esc(eur(r.pay))}</strong></div>
      <div class="d-stat"><span style="color:var(--leaf)">Остава за вас</span><strong class="num">${esc(eur(Math.max(0, r.you)))}</strong><small>${esc(eur(Math.max(0, r.you) / 12))} на месец</small></div>
      <div class="d-stat is-dark"><span>Към държавата</span><strong class="num">${esc(eur(r.take))}</strong></div>
    </div>
    <div class="tx-share"><strong class="num">${pct(r.share)}</strong>
      <span>от заработеното отиват в данъци и осигуровки. На заплата със същата цена на труда биха отишли ${pct(sal.share)} и бихте получили ${esc(eur(sal.net))} на година: с ${esc(eur(Math.abs(diff)))} ${diff >= 0 ? 'по-малко' : 'повече'}.</span></div>
    ${low ? `<p class="tx-zone is-above">Печалбата не стига за минималните осигуровки от ${esc(eur(r.ins))} на година: доплащате ги от джоба си.</p>` : ''}
    <figure class="tx-fig">
      <div class="bn-scope">
        <div class="tx-strip is-tall">${segs.map((s) => {
          const share = (s.v / r.pay) * 100;
          return `<span class="tx-seg" tabindex="0" style="flex:${share.toFixed(3)} 1 0;background:${s.fill}" ${tt(s.label, `${eur(s.v)} на година · ${pct(share)} от това, което плащат клиентите`, `${s.note} → ${s.to}`)} aria-label="${esc(s.label)}, ${esc(eur(s.v))}, ${pct(share)}">${share >= 9 ? pct(share, 0) : ''}</span>`;
        }).join('')}</div>
        ${FLOAT}
      </div>
      <ul class="tx-legend">${segs.map((s) => `
        <li><span class="tx-swatch" style="background:${s.fill}" aria-hidden="true"></span>
          <span class="tx-leg-name"><strong>${esc(s.label)}</strong><span>${esc(s.note)} · ${esc(s.to)}</span></span>
          <strong class="num">${esc(eur(s.v))}</strong><span class="tx-leg-pct">${pct((s.v / r.pay) * 100)}</span></li>`).join('')}</ul>
    </figure>`;
}

/** Калкулаторът за фирма. */
export function bizBlock(state) {
  const bs = bizState(state);
  return `
    <div class="tx-slider">
      <div class="tx-slider-top">
        <label for="biz-rev"><span>ПРОДАЖБИ НА ГОДИНА, БЕЗ ДДС</span><strong class="num" data-biz-rev>${esc(eur(bs.rev))}</strong></label>
        <div class="tx-years" role="group" aria-label="Година">
          ${[2026, 2027].map((y) => `<button type="button" data-action="biz-year" data-year="${y}" aria-pressed="${bs.year === y}">${y}</button>`).join('')}
        </div>
      </div>
      <input id="biz-rev" type="range" data-input="biz-rev" min="${REV_MIN}" max="${REV_MAX}" step="1000" value="${bs.rev}">
      <div class="tx-ticks tx-biz-ticks"><span>${eur(REV_MIN)}</span><span class="tx-th" style="left:${(((VAT_TH[bs.year] - REV_MIN) / (REV_MAX - REV_MIN)) * 100).toFixed(2)}%">праг за ДДС ${eur(VAT_TH[bs.year])}</span><span>${eur(REV_MAX)}</span></div>
      <label for="biz-costs" class="tx-biz-costs"><span>РАЗХОДИ ЗА ДОСТАВЧИЦИ</span><strong class="num" data-biz-costs>${bs.costs}% от продажбите</strong></label>
      <input id="biz-costs" type="range" data-input="biz-costs" min="0" max="80" step="5" value="${bs.costs}">
      <div id="biz-toggles">${bizToggles(bs)}</div>
    </div>
    <div id="biz-out" style="display:flex;flex-direction:column;gap:24px">${bizOut(bs)}</div>`;
}

/** Таблица: една и съща сума на месец — на заплата и с фирма (2027, без разходи). */
export const COMPARE = [1000, 2000, 3000, 5000, 8000];
export function compareRows(year = 2027) {
  return COMPARE.map((m) => {
    const e = m * 12;
    const sal = asSalary(e, year);
    const firms = bizCalc({ year, rev: e, costs: 0, clients: 'firms', vat: true });
    const people = bizCalc({ year, rev: e / (1 + VAT), costs: 0, clients: 'people', vat: true });
    return { month: m, sal, firms, people, forced: e > VAT_TH[year] };
  });
}

export function compareTable(year = 2027) {
  const cell = (share, month) => `<strong>${pct(share)}</strong><span>${esc(eur(month))} / мес.</span>`;
  return `
    <div class="tx-table-wrap">
      <table class="tx-table tx-compare">
        <caption class="kicker">Една и съща сума на месец, ${year} г.: колко взима държавата и колко остава за вас</caption>
        <thead><tr><th scope="col">Заработено на месец</th><th scope="col">На заплата</th><th scope="col">Фирма без ДДС или с клиенти фирми</th><th scope="col">Фирма с ДДС, клиенти хора</th></tr></thead>
        <tbody>${compareRows(year).map((r) => `<tr><th scope="row">${esc(eur(r.month))}</th>
          <td>${cell(r.sal.share, r.sal.net / 12)}</td>
          <td>${cell(r.firms.share, r.firms.you / 12)}${r.forced ? '<em>над прага: с ДДС</em>' : ''}</td>
          <td>${cell(r.people.share, r.people.you / 12)}</td></tr>`).join('')}</tbody>
      </table>
    </div>`;
}

/** По години, 2018–2027: дял за държавата при една и съща сума на месец. */
export const HIST_FROM = 2018;
export function historySeries(month) {
  const out = { salary: [], firm: [], people: [], years: [] };
  YRS.forEach((y, i) => {
    if (y < HIST_FROM) return;
    const e = month * 12;
    const ins = 12 * MIN_BY_YEAR[i] * SELF;
    out.years.push(y);
    out.salary.push(asSalary(e, y, CAP_BY_YEAR[i]).share);
    out.firm.push(bizCalc({ year: 2027, rev: e, costs: 0, clients: 'firms', vat: true }, ins).share);
    out.people.push(bizCalc({ year: 2027, rev: e / (1 + VAT), costs: 0, clients: 'people', vat: true }, ins).share);
  });
  return out;
}

export const HIST_AMOUNTS = [1500, 3000, 6000];
const LINES = [
  { key: 'salary', label: 'На заплата', color: '#111111', dash: '' },
  { key: 'firm', label: 'Фирма без ДДС или с клиенти фирми', color: '#178A3E', dash: '' },
  { key: 'people', label: 'Фирма с ДДС, клиенти хора', color: '#1E9C8C', dash: '8 6' },
];

export function historyChart(month) {
  const s = historySeries(month);
  const W = 960; const H = 320; const L = 48; const R = 24; const T = 20; const B = 40;
  const all = LINES.flatMap((l) => s[l.key]);
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  const x = (i) => L + (i / (s.years.length - 1)) * (W - L - R);
  const y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const grid = [];
  for (let v = lo; v <= hi; v += 5) grid.push(`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="tx-hc-grid"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end" class="tx-hc-ax">${v}%</text>`);
  const years = s.years.map((yr, i) => `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="tx-hc-ax">${yr}</text>`).join('');
  const lines = LINES.map((l) => `<polyline points="${s[l.key].map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${l.color}" stroke-width="4" stroke-linejoin="round"${l.dash ? ` stroke-dasharray="${l.dash}"` : ''}/>`).join('');
  const dots = LINES.map((l) => s[l.key].map((v, i) => {
    const yr = s.years[i];
    const body = l.key === 'salary'
      ? `таван ${eur(CAP_BY_YEAR[YRS.indexOf(yr)])}, минимална ${eur2(MIN_BY_YEAR[YRS.indexOf(yr)])}`
      : `10% печалба, 5% дивидент и осигуровки ${eur2(MIN_BY_YEAR[YRS.indexOf(yr)] * SELF)} на месец${l.key === 'people' ? ', плюс 20% ДДС' : ''}`;
    return `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="7" fill="${l.color}" stroke="#fff" stroke-width="2" tabindex="0" class="tx-hc-dot" ${tt(`${l.label}, ${yr}`, `${pct(v)} от ${eur(month)} на месец`, body + (yr === 2027 ? ' · проектобюджет' : ''))}><title>${esc(`${l.label}, ${yr}: ${pct(v)}`)}</title></circle>`;
  }).join('')).join('');
  return `
    <figure class="tx-fig">
      <div class="bn-scope tx-hc">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Дял за държавата по години при ${esc(eur(month))} на месец">${grid.join('')}${years}${lines}${dots}</svg>
        ${FLOAT}
      </div>
      <ul class="tx-hc-legend">${LINES.map((l) => `<li><span class="tx-hc-key" style="border-color:${l.color};border-style:${l.dash ? 'dashed' : 'solid'}"></span>${esc(l.label)} <strong class="num">${pct(s[l.key][s[l.key].length - 1])}</strong></li>`).join('')}</ul>
    </figure>`;
}

export function historyBlock(state) {
  const month = (state.ui['taxes-hist'] || {}).month || 3000;
  return `
    <div class="d-chips" role="group" aria-label="Сума на месец">
      ${HIST_AMOUNTS.map((m) => `<button type="button" data-action="hist-month" data-m="${m}" aria-pressed="${m === month}">${esc(eur(m))} на месец</button>`).join('')}
    </div>
    ${historyChart(month)}`;
}

