// „Имоти for dummies“: рисува графиките и калкулаторите в празните места на страницата (data-slot / data-calc).
import * as D from './data.js';
import * as C from './calc.js';
import { line, hbars, cols, wire, num, eur, pct, esc, SERIES } from './charts.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const city = (id) => D.CITIES.find((c) => c.id === id) || D.CITIES[0];
const yrs = (n) => `${num(n, n < 10 && n % 1 ? 1 : 0)} ${Math.abs(n - 1) < 1e-9 ? 'година' : 'години'}`;
const FMT = { eur: (v) => eur(v), pct: (v) => num(v, 1) + '%', pct2: (v) => num(v, 2) + '%', yr: (v) => yrs(v), mo: (v) => num(v) + ' мес.', m2: (v) => num(v) + ' кв.м', idx: (v) => num(v, 1), k: (v) => num(v) };

// ---------- Полета на калкулаторите ----------
const range = (k, label, min, max, step, value, f = 'k', hint = '') => `
  <label class="im-f"><span class="im-f-top"><span>${esc(label)}</span><output data-o="${k}">${esc(FMT[f](value))}</output></span>
    <input type="range" data-k="${k}" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${value}">${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
const money = (k, label, value, step = 1000, hint = '') => `
  <label class="im-f"><span class="im-f-top"><span>${esc(label)}</span></span>
    <span class="im-num"><i>€</i><input type="number" inputmode="numeric" data-k="${k}" min="0" step="${step}" value="${value}"></span>${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
const chips = (k, label, opts, value) => `
  <div class="im-f"><span class="im-f-top"><span>${esc(label)}</span></span>
    <div class="im-chips" role="group" aria-label="${esc(label)}" data-chips="${k}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}">${esc(l)}</button>`).join('')}</div></div>`;
const cityChips = (k = 'city', value = 'sofia', label = 'Град') => chips(k, label, D.CITIES.map((c) => [c.id, c.name]), value);

function read(box) {
  const s = {};
  $$('[data-k]', box).forEach((i) => { s[i.dataset.k] = i.value === '' ? 0 : Number(i.value); });
  $$('[data-chips]', box).forEach((g) => { const b = $('[aria-pressed="true"]', g); s[g.dataset.chips] = b ? b.dataset.v : null; });
  return s;
}
function setVal(box, k, v) {
  const i = $(`[data-k="${k}"]`, box);
  if (i) { i.value = v; const o = $(`[data-o="${k}"]`, box); if (o) o.textContent = FMT[i.dataset.f || 'k'](Number(v)); }
}
const stat = (label, value, cls = '') => `<div class="d-stat ${cls}"><span>${esc(label)}</span><strong class="num">${esc(value)}</strong></div>`;
const verdict = (text, good) => `<p class="im-verdict${good === true ? ' is-good' : good === false ? ' is-bad' : ''}">${text}</p>`;

// ---------- Графики (статични) ----------
function slotPrices() {
  const real = D.HPI.map((v, i) => (v / D.HICP[i]) * 100);
  const x = D.HPI_YEARS.map(String).concat(['2026 Q2']);
  return line({
    x, title: 'Индекс на цените на жилищата, 2015 = 100',
    series: [
      { name: 'Цени на жилищата', values: D.HPI.concat([D.HPI_LAST.value]) },
      { name: 'Цени на жилищата след инфлацията', values: real.concat([(D.HPI_LAST.value / D.HICP_2026) * 100]) },
    ],
    fmtKey: 'idx', yFmt: (v) => num(v),
  });
}
function slotRace() {
  const ys = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const hpi = ys.map((y) => D.HPI[D.HPI_YEARS.indexOf(y)]);
  const wage = ys.map((y) => (D.WAGE_BGN[y] / D.WAGE_BGN[2015]) * 100);
  const rent = ys.map((y) => D.RENT_IDX[y]);
  return line({ x: ys.map(String), title: 'Цени на жилищата, заплати и наеми, 2015 = 100', fmtKey: 'idx', yFmt: (v) => num(v),
    series: [{ name: 'Заплати', values: wage }, { name: 'Цени на жилищата', values: hpi }, { name: 'Наеми', values: rent }] });
}
function slotAskBars() {
  const rows = [...D.CITIES].sort((a, b) => b.ask - a.ask).map((c) => ({ label: c.name, value: c.ask, note: c.askRange ? `половината квартали между €${num(c.askRange[0])} и €${num(c.askRange[1])}` : '', hl: c.id === 'sofia' }));
  return hbars(rows, (v) => `€${num(v)}/кв.м`);
}
function slotAfford() {
  const r = D.MORTGAGE_RATE[D.MORTGAGE_RATE.length - 1] / 100;
  const body = D.CITIES.map((c) => {
    const pay = C.annuity(c.flat * 0.8, r, 30);
    const n = D.net(c.wage);
    return `<tr><th scope="row">${esc(c.name)}</th><td class="num">${eur(c.flat)}</td><td class="num">${eur(c.wage)}</td><td class="num">${num(c.flat / (c.wage * 12), 1)}</td>
      <td class="num">${num(c.flat / n)}</td><td class="num">${eur(c.flat * 0.2 + c.flat * 0.06)}</td><td class="num">${eur(pay)}</td><td class="num"><b>${pct(pay / n, 0)}</b></td></tr>`;
  }).join('');
  return `<div class="im-table"><table>
    <caption>Двустаен апартамент и средната заплата в града, 2026 г.</caption>
    <thead><tr><th scope="col">Град</th><th scope="col">Двустаен</th><th scope="col">Средна бруто заплата</th><th scope="col">Години бруто заплати</th><th scope="col">Месеци нето заплати</th><th scope="col">Нужни свои пари (20% + такси)</th><th scope="col">Вноска, 80% кредит, 30 г.</th><th scope="col">Вноската от една нето заплата</th></tr></thead>
    <tbody>${body}</tbody></table></div>`;
}
function slotDeals() {
  const x = D.DEAL_YEARS.map(String);
  return cols({ x, values: D.DEALS_BG, fmt: (v) => num(v) + ' сделки', yFmt: (v) => num(v / 1000) + ' хил.', title: 'Продажби на имоти в България по години', hl: D.DEAL_YEARS.indexOf(2008) });
}
function slotDealsCities() {
  const rows = D.CITIES.map((c) => ({ label: c.name, value: c.deals[c.deals.length - 1], note: `${pct(c.deals9[1] / c.deals9[0] - 1)} през януари–септември 2026`, hl: c.id === 'sofia' }));
  return hbars(rows, (v) => num(v));
}
function slotBuild() {
  return line({ x: D.BUILD_YEARS.map(String), title: 'Разрешени и завършени жилища по години', fmtKey: 'k', yFmt: (v) => num(v / 1000) + ' хил.',
    series: [{ name: 'Жилища в издадени разрешителни', values: D.PERMITS }, { name: 'Завършени жилища', values: D.COMPLETED }] });
}
function slotRates() {
  const ys = D.RATE_YEARS;
  return line({ x: ys.map(String), title: 'Лихви и инфлация, %', fmtKey: 'pct', yFmt: (v) => num(v) + '%', zero: true,
    series: [
      { name: 'Лихва по нови жилищни кредити', values: D.MORTGAGE_RATE },
      { name: 'Инфлация', values: ys.map((y) => D.INFL[y] ?? null) },
      { name: 'Лихва по нови срочни депозити', values: ys.map((y) => D.DEPOSIT_RATE[y] ?? null) },
    ] });
}
function slotLoans() {
  const ys = Object.keys(D.LOAN_STOCK).map(Number);
  return cols({ x: ys.map(String).concat(['10.2026']), values: ys.map((y) => D.LOAN_STOCK[y]).concat([D.LOAN_LAST.stock]), fmt: (v) => '€' + num(v / 1000, 1) + ' млрд.', yFmt: (v) => num(v / 1000) + ' млрд.', title: 'Жилищни кредити, остатък в края на годината', colorAt: (i) => (i === ys.length ? '#D9480F' : '#111111') });
}

// ---------- Калкулатор: колко скъпо жилище мога да си позволя ----------
const costsOf = (price, loan, c) => C.purchaseCosts({ price, taxValue: 0, localTax: c.tax, broker: 0.025, loan, bankFees: loan > 0 ? 350 : 0 });
const costsFor = (price, loan, c) => costsOf(price, loan, c).total;
const calcs = {};
calcs.afford = {
  form: () => `${cityChips()}
    ${money('income', 'Нетен доход на домакинството на месец', 2400, 50, 'Всичко, което влиза по сметката: заплати, наеми, хонорари.')}
    ${money('debts', 'Вноски по други кредити на месец', 0, 10)}
    ${money('savings', 'Спестявания за жилището', 40000, 1000)}
    ${range('rate', 'Лихва', 1.5, 7, 0.05, 2.6, 'pct2')}
    ${range('years', 'Срок', 5, 30, 1, 30, 'yr')}
    ${chips('rules', 'Правила на БНБ', [['now', 'Сега: 85% и 50%'], ['next', 'От 1.02.2027: 80% и 45%']], 'next')}`,
  out(s) {
    const c = city(s.city);
    const rule = D.BNB_RULES[s.rules] || D.BNB_RULES.next;
    const pay = Math.max(0, s.income * rule.dsti - s.debts);
    const Lmax = C.principalFor(pay, s.rate / 100, s.years);
    const feasible = (P) => { const L = Math.min(Lmax, rule.ltv * P); return P - L + costsFor(P, L, c) <= s.savings; };
    let lo = 0, hi = 3e6;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (feasible(m)) lo = m; else hi = m; }
    const P = Math.floor(lo / 500) * 500;
    const L = Math.min(Lmax, rule.ltv * P);
    const cash = P - L + costsFor(P, L, c);
    // Двете граници поотделно: само според дохода (ако спестяванията стигат) и само според спестяванията (ако доходът стига).
    const byIncome = Math.floor(Lmax / rule.ltv / 500) * 500;
    const cashForIncome = byIncome - Lmax + costsFor(byIncome, Lmax, c);
    let a = 0, b = 3e6;
    for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (m * (1 - rule.ltv) + costsFor(m, rule.ltv * m, c) <= s.savings) a = m; else b = m; }
    const bySavings = Math.floor(a / 500) * 500;
    const savingsBind = bySavings <= byIncome;
    if (P <= 0) return verdict(`С тези доходи и спестявания не стига за жилище. Банката дава най-много ${pct(rule.ltv, 0)} от цената, а за останалото и таксите (около 7%) трябват ваши пари. ${Lmax > 0 ? `Доходът ви стига за кредит до ${eur(Lmax)}; за жилище с такъв кредит ще ви трябват около ${eur(cashForIncome)} свои пари.` : 'Въведете нетния доход на домакинството.'}`, false);
    const monthly = C.annuity(L, s.rate / 100, s.years);
    const fees = costsOf(P, L, c);
    const down = P - L;
    const flatOk = P >= c.flat;
    const own = pct(1 - rule.ltv, 0);
    const why = savingsBind
      ? `<b>Ограничават ви спестяванията, не доходът.</b> Доходът ви позволява вноска до ${pct(rule.dsti, 0)} от него (${eur(pay)} на месец), тоест кредит до ${eur(Lmax)}. Но банката дава най-много ${pct(rule.ltv, 0)} от цената, а другите ${own} и таксите (около ${pct(fees.pct, 1)} от цената) трябва да са ваши пари. С ${eur(s.savings)} това стига за жилище до <b>${eur(P)}</b>: ${eur(down)} първоначална вноска и ${eur(fees.total)} такси и данъци.${byIncome > P ? ` За жилище за ${eur(byIncome)}, колкото позволява доходът, ще ви трябват около ${eur(cashForIncome)} свои пари.` : ''}`
      : `Спестяванията ви биха стигнали за жилище до ${eur(bySavings)}. Но вноските по всички кредити не може да надхвърлят ${pct(rule.dsti, 0)} от дохода (${eur(pay)} на месец), затова банката ще даде най-много ${eur(Lmax)}. Доходът решава: най-скъпото жилище е <b>${eur(P)}</b> — кредитът плюс ${eur(cash)} ваши пари.`;
    return `<div class="d-stats">${stat('Доходът стига за кредит до', eur(Lmax), savingsBind ? '' : 'is-dark')}${stat(`Спестяванията стигат за ${own} и таксите на жилище до`, eur(bySavings), savingsBind ? 'is-dark' : '')}</div>
      ${verdict(why)}
      <div class="d-stats">${stat('Значи мога да купя до', eur(P), 'is-dark')}${stat(`В ${c.name} това е около`, num(P / c.ask) + ' кв.м')}${stat('Кредит', eur(L))}${stat('Вноска', eur(monthly) + '/мес.')}</div>
      <ul class="im-items"><li><span><b>Първоначална вноска</b><small>Цената минус кредита: ${pct(down / P, 0)} от цената.</small></span><strong class="num">${eur(down)}</strong></li>
      ${fees.items.map((x) => `<li><span><b>${esc(x.label)}</b><small>${esc(x.note)}</small></span><strong class="num">${eur(x.v)}</strong></li>`).join('')}
      <li class="is-total"><span><b>Свои пари общо</b><small>${eur(down)} вноска + ${eur(fees.total)} такси и данъци (${pct(fees.pct, 1)} от цената)</small></span><strong class="num">${eur(cash)}</strong></li></ul>
      ${verdict(`Обявената цена в ${esc(c.name)} е около €${num(c.ask)}/кв.м. ${flatOk ? `Средният двустаен там (${eur(c.flat)}) е по джоба ви.` : `Средният двустаен там (${eur(c.flat)}) не е по джоба ви: липсват ${eur(c.flat - P)}.`}`, flatOk)}`;
  },
};

// ---------- Калкулатор: цена + такси ----------
calcs.costs = {
  form: () => `${money('price', 'Цена на жилището', 150000, 1000)}
    ${money('taxValue', 'Данъчна оценка (ако я знаете)', 0, 1000, 'Ако е по-висока от цената, данъкът и таксите се смятат от нея.')}
    ${cityChips()}
    ${chips('broker', 'Брокер (без ДДС)', [['0', 'Без'], ['0.02', '2%'], ['0.025', '2,5%'], ['0.03', '3%']], '0.025')}
    ${range('loanPct', 'Кредит, % от цената', 0, 85, 5, 80, 'pct')}`,
  out(s) {
    const c = city(s.city);
    const loan = (s.price * s.loanPct) / 100;
    const r = C.purchaseCosts({ price: s.price, taxValue: s.taxValue, localTax: c.tax, broker: Number(s.broker), loan });
    const cash = s.price - loan + r.total;
    return `<div class="d-stats">${stat('Такси и данъци', eur(r.total), 'is-dark')}${stat('Отгоре на цената', pct(r.pct))}${stat('Трябват ви свои пари', eur(cash))}</div>
      <ul class="im-items">${r.items.map((x) => `<li><span><b>${esc(x.label)}</b><small>${esc(x.note)}</small></span><strong class="num">${eur(x.v)}</strong></li>`).join('')}
      <li class="is-total"><span><b>Общо отгоре</b></span><strong class="num">${eur(r.total)}</strong></li></ul>`;
  },
};

// ---------- Същото жилище през годините ----------
calcs.history = {
  form: () => `${cityChips()}${range('m2', 'Големина', 40, 120, 5, 65, 'm2')}`,
  out(s) {
    const c = city(s.city);
    const p = D.cityPrice(c);
    const rows = p.years.map((y, i) => {
      const price = p.values[i] * s.m2;
      const ri = D.RATE_YEARS.indexOf(y);
      const rate = D.MORTGAGE_RATE[ri] / 100;
      const costs = costsFor(price, price * 0.8, c);
      const pay = C.annuity(price * 0.8, rate, y < 2015 ? 25 : 30);
      const wage = y === 2026 ? D.WAGE_2026 : D.WAGE_BGN[y] ? D.WAGE_BGN[y] / D.BGN : null;
      return { y, price, costs, pay, rate, wage, est: y >= p.estFrom };
    });
    const x = rows.map((r) => (r.y === 2026 ? '2026 Q2' : String(r.y)));
    const first = rows[0], last = rows[rows.length - 1], r15 = rows.find((r) => r.y === 2015);
    return `<div class="d-stats">${stat(`${num(s.m2)} кв.м, ${x[0]}`, eur(first.price))}${stat(`${num(s.m2)} кв.м, 2015`, eur(r15.price))}${stat(`${num(s.m2)} кв.м, ${x[x.length - 1]}`, eur(last.price), 'is-dark')}</div>
      <h3 class="im-h3">Цена плюс такси, €</h3>
      ${line({ x, title: 'Цена плюс такси по години', fmtKey: 'eur', yFmt: (v) => num(v / 1000) + ' хил.', series: [{ name: 'Цена плюс такси', values: rows.map((r) => r.price + r.costs) }] })}
      <h3 class="im-h3">Месечна вноска при 20% свои пари и средната лихва за годината</h3>
      ${line({ x, title: 'Месечна вноска по години', fmtKey: 'eur', yFmt: (v) => '€' + num(v), series: [{ name: 'Вноска', values: rows.map((r) => r.pay) }] })}
      <div class="im-table"><table><caption>${esc(c.name)}, ${num(s.m2)} кв.м</caption>
      <thead><tr><th scope="col">Година</th><th scope="col">€/кв.м</th><th scope="col">Цена</th><th scope="col">Такси</th><th scope="col">Лихва</th><th scope="col">Вноска</th><th scope="col">Вноската в средни заплати*</th><th scope="col">Цената в средни заплати*</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr${r.est ? ' class="is-est"' : ''}><th scope="row">${x[i]}${r.est ? '<sup>о</sup>' : ''}</th><td class="num">${eur(r.price / s.m2)}</td><td class="num">${eur(r.price)}</td><td class="num">${eur(r.costs)}</td><td class="num">${num(r.rate * 100, 2)}%</td><td class="num">${eur(r.pay)}</td><td class="num">${r.wage ? pct(r.pay / r.wage, 0) : '—'}</td><td class="num">${r.wage ? num(r.price / r.wage) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <p class="im-note">о — оценка: цената от НСИ за 2014 г., пренесена с индекса на цените в града. Таксите са по днешните правила. До 2014 г. вноската е за 25 години, след това за 30. *Средна бруто заплата в страната (НСИ); за 2009–2014 г. не е показана.</p>`;
  },
};

// ---------- Ипотечен калкулатор ----------
calcs.mortgage = {
  form: () => `${money('price', 'Цена на жилището', 180000, 1000)}
    ${range('down', 'Свои пари, % от цената', 10, 100, 1, 20, 'pct', 'От 1 февруари 2027 г. банката дава най-много 80% от оценката.')}
    ${range('rate', 'Лихва', 1.5, 8, 0.05, 2.5, 'pct2', `Средната за нов кредит е ${num(D.RATE_LAST.rate, 2)}% (ГПР ${num(D.RATE_LAST.aprc, 2)}%), ${D.RATE_LAST.label}.`)}
    ${range('years', 'Срок', 5, 30, 1, 30, 'yr')}
    ${money('extra', 'Предсрочно погасяване всеки месец', 0, 50, 'Вноската остава същата, а срокът се скъсява.')}
    ${range('shock', 'Ако след 5 години лихвата се вдигне с', 0, 4, 0.25, 0, 'pct2', 'Почти всички жилищни кредити у нас са с плаваща лихва.')}`,
  out(s) {
    const loan = s.price * (1 - s.down / 100);
    if (loan <= 0) return verdict('Без кредит: плащате цялата цена със свои пари.');
    const r = s.rate / 100;
    const base = C.schedule({ principal: loan, rate: r, years: s.years });
    const sc = C.schedule({ principal: loan, rate: r, years: s.years, extra: s.extra, shock: s.shock > 0 ? { year: 6, rate: r + s.shock / 100 } : null });
    const pay = base.payment;
    const shockPay = s.shock > 0 && sc.rows[5] ? sc.rows[5].payment : null;
    const needNet = (shockPay || pay) / 0.45;
    const saved = base.interest - sc.interest;
    const young = Math.min(loan, 51129.19) * r * 0.1;
    const x = sc.rows.map((row) => String(row.year));
    let cumI = 0;
    const cum = sc.rows.map((row) => (cumI += row.interest));
    return `<div class="d-stats">${stat('Месечна вноска', eur(pay, 2), 'is-dark')}${stat('Кредит', eur(loan))}${stat('Лихви общо', eur(sc.interest))}${stat('Връщате общо', eur(sc.paid))}</div>
      ${verdict(`За да ви одобрят, нетният доход трябва да е поне <b>${eur(needNet)}</b> на месец (вноската до 45% от дохода)${shockPay ? `, защото след вдигането на лихвата вноската става <b>${eur(shockPay, 2)}</b>` : ''}. ${s.extra > 0 ? `С ${eur(s.extra)} отгоре всеки месец изплащате кредита за ${yrs(sc.months / 12)} вместо ${yrs(s.years)} и спестявате ${eur(saved)} лихви.` : `На всяко взето евро връщате ${num(sc.paid / loan, 2)} евро.`}`)}
      <h3 class="im-h3">Остатък по кредита и платени лихви, €</h3>
      ${line({ x, title: 'Остатък и платени лихви по години', fmtKey: 'eur', yFmt: (v) => num(v / 1000) + ' хил.', series: [{ name: 'Остатък по кредита', values: sc.rows.map((row) => row.balance) }, { name: 'Платени лихви до момента', values: cum }] })}
      <details class="im-more"><summary>Погасителен план по години</summary><div class="im-table"><table><thead><tr><th scope="col">Година</th><th scope="col">Вноска</th><th scope="col">Лихва</th><th scope="col">Главница</th><th scope="col">Остатък</th></tr></thead>
      <tbody>${sc.rows.map((row) => `<tr><th scope="row">${row.year}</th><td class="num">${eur(row.payment + s.extra, 2)}</td><td class="num">${eur(row.interest)}</td><td class="num">${eur(row.principal)}</td><td class="num">${eur(row.balance)}</td></tr>`).join('')}</tbody></table></div></details>
      <p class="im-note">Млади семейства (граждански брак, поне единият под 35 г.) могат да приспаднат от облагаемия доход лихвите върху първите €51 129 от кредита за единственото си жилище. Тук това е около <b>${eur(young)}</b> по-малко данък през първата година.</p>`;
  },
};

// ---------- Пестя или купувам сега ----------
const months = (m) => { const y = Math.floor(m / 12), r = m % 12; return [y ? `${y} г.` : '', r ? `${r} мес.` : ''].filter(Boolean).join(' ') || '0'; };
calcs.save = {
  form: () => `${cityChips()}${money('price', 'Цена на жилището днес', 150000, 1000)}
    ${money('have', 'Спестено досега', 10000, 1000)}
    ${money('monthly', 'Спестявам на месец', 600, 50)}
    ${chips('goal', 'Какво събирам', [['20', 'С кредит: 20% вноска + такси'], ['15', 'С кредит до 1.02.2027: 15% + такси'], ['100', 'Без кредит: цялата цена + такси']], '20')}
    ${range('growth', 'Жилищата поскъпват с … на година', -5, 15, 0.5, 6, 'pct')}
    ${range('deposit', 'Спестяванията ми носят', 0, 8, 0.25, 1.5, 'pct2', `Срочен депозит: средно ${num(D.RATE_LAST.deposit, 2)}% (${D.RATE_LAST.label}).`)}
    ${range('saveGrowth', 'Спестяването ми расте с … на година', 0, 10, 0.5, 5, 'pct', 'Колкото растат заплатите ви.')}
    ${range('rate', 'Лихва по кредита', 1.5, 8, 0.05, 2.5, 'pct2')}`,
  out(s) {
    const c = city(s.city);
    const downShare = Number(s.goal) / 100;
    const loanShare = 1 - downShare;
    // Таксите и данъците по днешните ставки в града, като дял от цената; растат заедно с нея.
    const goalAt = (price) => price * downShare + costsOf(price, price * loanShare, c).total;
    const feeShare = s.price > 0 ? costsOf(s.price, s.price * loanShare, c).pct : 0.07;
    const need = downShare + feeShare;
    const r = C.yearsToSave({ price: s.price, have: s.have, monthly: s.monthly, saveGrowth: s.saveGrowth / 100, deposit: s.deposit / 100, growth: s.growth / 100, need, needAt: goalAt });
    const noLoan = loanShare <= 0;
    const goalName = noLoan ? 'Цел: цялата цена и таксите' : `Цел: ${pct(downShare, 0)} вноска и таксите`;
    const chart = line({ x: r.path.map((p) => months(p.month)), title: 'Спестено и целта по месеци', fmtKey: 'eur', yFmt: (v) => num(v / 1000) + ' хил.', series: [{ name: 'Спестено', values: r.path.map((p) => p.pot) }, { name: goalName, values: r.path.map((p) => p.need) }] });
    const what = noLoan ? `цялата цена и таксите (${pct(feeShare, 1)} от цената)` : `${pct(downShare, 0)} първоначална вноска и таксите (${pct(feeShare, 1)} от цената), общо ${pct(need, 1)}; останалото дава банката`;
    // Къде отиват спестяванията при покупката: вноската и всяка такса поотделно.
    const breakdown = (price) => {
      const loan = price * loanShare;
      const f = costsOf(price, loan, c);
      const down = price - loan;
      return `<ul class="im-items"><li><span><b>${noLoan ? 'Цената на жилището' : 'Първоначална вноска'}</b><small>${noLoan ? 'Без кредит.' : `${pct(downShare, 0)} от цената; останалите ${pct(loanShare, 0)} дава банката.`}</small></span><strong class="num">${eur(down)}</strong></li>
        ${f.items.map((x) => `<li><span><b>${esc(x.label)}</b><small>${esc(x.note)}</small></span><strong class="num">${eur(x.v)}</strong></li>`).join('')}
        <li class="is-total"><span><b>Целта</b><small>${eur(down)} ${noLoan ? 'цена' : 'вноска'} + ${eur(f.total)} такси и данъци (${pct(f.pct, 1)} от цената)</small></span><strong class="num">${eur(down + f.total)}</strong></li></ul>`;
    };
    const loanNow = s.price * loanShare;
    const payNow = C.annuity(loanNow, s.rate / 100, 30);
    if (r.months == null) return `<div class="d-stats">${stat('Ще съберете', 'никога', 'is-dark')}${stat('Целта днес', eur(goalAt(s.price)))}</div>${verdict(`Събирате ${what}. Но жилището поскъпва по-бързо, отколкото спестявате, и целта бяга. Спестявайте повече, търсете по-евтино жилище или купете с кредит.`, false)}${breakdown(s.price)}${chart}`;
    if (r.months === 0) return `<div class="d-stats">${stat('Вече имате', eur(s.have), 'is-dark')}${stat('Целта днес', eur(goalAt(s.price)))}</div>${verdict(`Спестеното вече стига за ${what}.${!noLoan ? ` Кредитът би бил около ${eur(loanNow)}, с вноска около ${eur(payNow)} на месец за 30 години.` : ''}`, true)}${breakdown(s.price)}`;
    const loanThen = r.price * loanShare;
    const payThen = C.annuity(loanThen, s.rate / 100, 30);
    return `<div class="d-stats">${stat('Ще съберете за', months(r.months), 'is-dark')}${stat('Тогава жилището ще струва', eur(r.price))}${stat('Ще имате спестени', eur(r.pot))}${!noLoan ? stat('Кредит тогава', eur(loanThen)) : stat('Поскъпване, докато пестите', eur(r.price - s.price))}</div>
      ${verdict(`Събирате ${what}. Докато пестите, жилището поскъпва с ${eur(r.price - s.price)}, затова и целта расте: от ${eur(goalAt(s.price))} днес до ${eur(goalAt(r.price))}.${!noLoan ? ` Тогава кредитът ще е около ${eur(loanThen)}, с вноска около ${eur(payThen)} на месец за 30 години. Ако купите днес, кредитът е около ${eur(loanNow)} и вноската около ${eur(payNow)}, но трябват ${eur(goalAt(s.price))} свои пари веднага.` : ''}`)}
      <p class="im-note">Целта в деня на покупката, по днешните ставки в ${esc(c.name)}:</p>${breakdown(r.price)}${chart}`;
  },
  preset(box, s) { setVal(box, 'price', city(s.city).flat); },
};

// ---------- Купувам за инвестиция или държа парите другаде ----------
calcs.invest = {
  form: () => `${cityChips()}${money('price', 'Цена на жилището', 120000, 1000)}
    ${money('rent', 'Наем на месец', 500, 10)}
    ${range('vacancy', 'Празни месеци в годината', 0, 4, 0.5, 1, 'mo')}
    ${range('upkeep', 'Поддръжка, ремонти, данък, застраховка (% от цената на година)', 0, 3, 0.1, 1, 'pct')}
    ${range('growth', 'Поскъпване на година', -5, 15, 0.5, 4, 'pct')}
    ${range('rentGrowth', 'Ръст на наема на година', -2, 12, 0.5, 4, 'pct')}
    ${range('alt', 'Алтернативата носи на година', 0, 10, 0.25, 6, 'pct2', 'Депозит около 1,5%, държавни облигации около 2,5–3,5%, световен индексен фонд в дългосрочен план 6–7% (с риск).')}
    ${range('inflation', 'Инфлация', 0, 10, 0.5, 3.5, 'pct')}
    ${range('years', 'За колко години', 1, 30, 1, 15, 'yr')}`,
  out(s) {
    const r = C.investVsAlt({ price: s.price, costs: 0.06, rent: s.rent, vacancy: s.vacancy, upkeep: s.upkeep / 100, growth: s.growth / 100, rentGrowth: s.rentGrowth / 100, alt: s.alt / 100, inflation: s.inflation / 100, years: s.years, tax: 0.09 });
    const last = r.rows[r.rows.length - 1];
    const win = last.prop >= last.alt;
    const x = r.rows.map((row) => String(row.year));
    return `<div class="d-stats">${stat('Брутна доходност от наем', pct(r.grossYield))}${stat('Нетна доходност', pct(r.netYield))}${stat(`Имотът след ${yrs(s.years)}`, eur(last.propReal), win ? 'is-dark' : '')}${stat(`Алтернативата след ${yrs(s.years)}`, eur(last.altReal), win ? '' : 'is-dark')}</div>
      ${verdict(`Сумите са в днешни пари (след инфлацията). Влагате ${eur(r.cash)} с таксите. ${win ? `Имотът печели с ${eur(last.propReal - last.altReal)}.` : `Алтернативата печели с ${eur(last.altReal - last.propReal)}.`} Имотът включва наемите след 9% данък, вложени при същата доходност, и 3% разходи при продажбата.`, win)}
      ${line({ x, title: 'Имот срещу алтернатива, в днешни пари', fmtKey: 'eur', yFmt: (v) => num(v / 1000) + ' хил.', series: [{ name: 'Имот под наем', values: r.rows.map((row) => row.propReal) }, { name: 'Парите в алтернативата', values: r.rows.map((row) => row.altReal) }] })}`;
  },
  preset(box, s) { const c = city(s.city); setVal(box, 'price', c.flat); setVal(box, 'rent', c.rent || Math.round((c.flat * c.yield) / 12 / 10) * 10); },
};

// ---------- Наем или собствено ----------
calcs.rent = {
  form: () => `${cityChips()}${money('price', 'Цена на жилището', 178000, 1000)}
    ${money('rent', 'Наем за същото жилище на месец', 600, 10)}
    ${range('down', 'Свои пари, % от цената', 20, 100, 1, 20, 'pct')}
    ${range('rate', 'Лихва по кредита', 1.5, 8, 0.05, 2.6, 'pct2')}
    ${range('growth', 'Поскъпване на жилището на година', -5, 12, 0.5, 4, 'pct')}
    ${range('rentGrowth', 'Ръст на наема на година', -2, 12, 0.5, 4, 'pct')}
    ${range('invest', 'Наемателят инвестира свободните си пари при', 0, 10, 0.25, 5, 'pct2', 'Свободните пари на наемателя: първоначалната вноска, таксите и разликата във вноските.')}
    ${range('upkeep', 'Разходи на собственика (% от цената на година)', 0, 3, 0.1, 1, 'pct', 'Данък сгради, застраховка, ремонти, фонд „Ремонт“ на входа.')}
    ${range('inflation', 'Инфлация', 0, 10, 0.5, 3.5, 'pct')}
    ${range('horizon', 'Колко години ще живеете там', 1, 30, 1, 15, 'yr')}`,
  out(s) {
    const r = C.rentVsBuy({ price: s.price, down: s.down / 100, costs: 0.065, rate: s.rate / 100, years: 30, growth: s.growth / 100, rent: s.rent, rentGrowth: s.rentGrowth / 100, invest: s.invest / 100, inflation: s.inflation / 100, upkeep: s.upkeep / 100, sellCost: 0.03, horizon: s.horizon });
    const L = r.last;
    const buyWins = L.buyer >= L.renter;
    const ratio = s.price / (s.rent * 12);
    const x = r.rows.map((row) => String(row.year));
    return `<div class="d-stats">${stat('Вноска по кредита', eur(r.payment) + '/мес.')}${stat('Наем днес', eur(s.rent) + '/мес.')}${stat(`Купувачът след ${yrs(s.horizon)}`, eur(L.buyerReal), buyWins ? 'is-dark' : '')}${stat(`Наемателят след ${yrs(s.horizon)}`, eur(L.renterReal), buyWins ? '' : 'is-dark')}</div>
      ${verdict(`${buyWins ? `<b>Купуването печели</b> с ${eur(L.buyerReal - L.renterReal)} в днешни пари.` : `<b>Наемането печели</b> с ${eur(L.renterReal - L.buyerReal)} в днешни пари.`} ${r.even != null ? `Купуването излиза напред след ${yrs(r.even)}.` : `За ${yrs(s.horizon)} купуването не наваксва таксите и пропуснатата доходност.`} Цената е ${num(ratio, 1)} годишни наема${ratio > 25 ? ': скъпо спрямо наема' : ratio < 18 ? ': евтино спрямо наема' : ''}.`, buyWins)}
      ${line({ x, title: 'Имущество на купувача и на наемателя, в днешни пари', fmtKey: 'eur', yFmt: (v) => num(v / 1000) + ' хил.', series: [{ name: 'Купувам', values: r.rows.map((row) => row.buyerReal) }, { name: 'Наемам и инвестирам свободните пари', values: r.rows.map((row) => row.renterReal) }] })}
      <p class="im-note">Купувачът: жилището минус остатъка по кредита и 3% разходи при продажба, плюс вложеното, ако неговите разходи са по-малки от наема. Наемателят: вложените първоначална вноска и такси плюс всеки месец разликата, ако наемът е по-малък от вноската и разходите на собственика. Без данъци върху печалбата от вложенията.</p>`;
  },
  preset(box, s) { const c = city(s.city); setVal(box, 'price', c.flat); setVal(box, 'rent', c.rent || Math.round((c.flat * c.yield) / 12 / 10) * 10); },
};

// ---------- Пенсия и наем ----------
calcs.pension = {
  form: () => `${money('pension', 'Очаквана пенсия на месец (в днешни пари)', Math.round(D.PENSION.avg), 10, `Средната пенсия е ${eur(D.PENSION.avg, 2)} (${D.PENSION.avgLabel}).`)}
    ${money('rent', 'Наем днес на месец', 600, 10, 'Двустаен в София около €600, в Пловдив, Варна и Бургас около €400–500.')}
    ${range('realRent', 'Наемът расте над инфлацията с', -1, 4, 0.25, 1, 'pct2')}
    ${range('life', 'Години в пенсия', 10, 30, 1, 17, 'yr', `На 65 г. в България средно се живее още ${num(D.LIFE65.total, 1)} години (мъже ${num(D.LIFE65.men, 1)}, жени ${num(D.LIFE65.women, 1)}).`)}
    ${range('age', 'На колко години сте сега', 20, 64, 1, 35, 'k')}
    ${range('realReturn', 'Спестяванията носят над инфлацията', 0, 5, 0.25, 2, 'pct2')}`,
  out(s) {
    const toRet = Math.max(0, 65 - s.age);
    const rentAt65 = s.rent * Math.pow(1 + s.realRent / 100, toRet);
    const cap = C.rentCapital({ rent: rentAt65, years: s.life, realReturn: s.realReturn / 100, realRentGrowth: s.realRent / 100 });
    const i = Math.pow(1 + s.realReturn / 100, 1 / 12) - 1;
    const n = toRet * 12;
    const monthly = n ? (i ? (cap * i) / (Math.pow(1 + i, n) - 1) : cap / n) : null;
    const share = s.pension > 0 ? rentAt65 / s.pension : Infinity;
    const ownCost = 60;
    return `<div class="d-stats">${stat('Наемът на 65 г.', eur(rentAt65) + '/мес.')}${stat('От пенсията', Number.isFinite(share) ? pct(share, 0) : 'няма пенсия', share > 0.5 ? 'is-dark' : '')}${stat('Нужни пари на 65 г.', eur(cap))}${stat('Да пестите на месец до 65 г.', monthly ? eur(monthly) : '—')}</div>
      ${verdict(!Number.isFinite(share) ? `Без пенсия целият наем трябва да идва от спестявания: ${eur(cap)} за ${yrs(s.life)}.` : share >= 1 ? `Наемът изяжда цялата пенсия и още ${eur(rentAt65 - s.pension)}. Без спестявания или собствено жилище това не върви.` : `Наемът взима ${pct(share, 0)} от пенсията; остават ${eur(s.pension - rentAt65)} за всичко друго. Собственикът на жилище плаща само данък, поддръжка и вход: около ${eur(ownCost)} на месец.`, share < 0.35)}
      <p class="im-note">Всички суми са в днешни пари. „Нужни пари на 65 г.“: колко трябва да имате, за да плащате наема ${yrs(s.life)}, ако остатъкът носи ${num(s.realReturn, 2)}% над инфлацията.</p>`;
  },
};

// ---------- Данъци: сгради и наем ----------
calcs.tax = {
  form: () => `${cityChips()}${money('taxValue', 'Данъчна оценка на жилището', 60000, 1000, 'Пише я в удостоверението за данъчна оценка; обикновено е доста под пазарната цена.')}
    ${chips('main', 'Това ли е основното ви жилище?', [['1', 'Да (50% отстъпка)'], ['0', 'Не']], '1')}
    ${money('rent', 'Ако го давате под наем: наем на месец', 0, 10)}`,
  out(s) {
    const c = city(s.city);
    const k = s.main === '1' ? 0.5 : 1;
    const t = (mult) => s.taxValue * mult * (c.ptax / 1000) * k;
    const steps = [[2026, 1], [2027, 1.3], [2028, 1.3 * 1.35], [2029, 1.3 * 1.35 * 1.35]];
    const rt = C.rentTax(s.rent);
    return `<div class="d-stats">${steps.map(([y, m]) => stat(`Данък сгради ${y}`, eur(t(m), 2), y === 2026 ? 'is-dark' : '')).join('')}</div>
      ${verdict(`В ${esc(c.name)} данъкът е ${num(c.ptax, 3).replace(/0+$/, '').replace(/,$/, '')}‰ от данъчната оценка${k < 1 ? ', наполовина за основно жилище' : ''}. Оценките растат с 30% през 2027 г. и с по 35% през 2028 и 2029 г., ако общината не смени ставката. Отделно се плаща такса за битови отпадъци.`)}
      ${s.rent > 0 ? `<div class="d-stats">${stat('Наем за година', eur(rt.year))}${stat('Данък за година', eur(rt.tax), 'is-dark')}${stat('Авансово на тримесечие', eur(rt.tax / 4))}${stat('Ефективно', pct(rt.effective, 0))}</div>
        <p class="im-note">10% данък върху наема минус 10% признати разходи. Ако наемателят е човек, авансите се плащат до края на месеца след тримесечието (без четвъртото), а годишната декларация — до 30 април. Ако е фирма, тя удържа данъка.</p>` : ''}`;
  },
};

// ---------- Свързване ----------
function mountCalc(box) {
  const def = calcs[box.dataset.calc];
  if (!def) return;
  box.innerHTML = `<div class="im-calc-form">${def.form()}</div><div class="im-calc-out" aria-live="polite"></div>`;
  const out = $('.im-calc-out', box);
  const run = () => { out.innerHTML = def.out(read(box)); wire(out, FMT); };
  box.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.k) { const o = $(`[data-o="${t.dataset.k}"]`, box); if (o) o.textContent = FMT[t.dataset.f || 'k'](Number(t.value)); }
    run();
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chips] button');
    if (!b) return;
    const g = b.closest('[data-chips]');
    $$('button', g).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (g.dataset.chips === 'city' && def.preset) def.preset(box, read(box));
    run();
  });
  if (def.preset) def.preset(box, read(box));
  run();
}

const SLOTS = { prices: slotPrices, race: slotRace, ask: slotAskBars, afford: slotAfford, deals: slotDeals, dealsCities: slotDealsCities, build: slotBuild, rates: slotRates, loans: slotLoans };

export function mount(root = document) {
  $$('[data-slot]', root).forEach((el) => { const f = SLOTS[el.dataset.slot]; if (f) el.innerHTML = f(); });
  $$('[data-calc]', root).forEach(mountCalc);
  wire(root, FMT);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mount());
  else mount();
}

export { calcs, SERIES };
