// Сметките на калкулаторите в „Имоти for dummies“. Само математика, без страницата:
// същият файл се зарежда от public/imoti-for-dummies.html и от тестовете (tests/imoti.test.js).
// Всички суми са в евро, лихвите и ръстовете — като дроби (0,03 = 3%).

/** Месечна вноска по анюитетен кредит. */
export function annuity(principal, rate, years) {
  const n = Math.round(years * 12);
  if (principal <= 0 || n <= 0) return 0;
  const i = rate / 12;
  if (i === 0) return principal / n;
  return (principal * i) / (1 - Math.pow(1 + i, -n));
}

/** Най-голям кредит за дадена вноска. */
export function principalFor(payment, rate, years) {
  const n = Math.round(years * 12);
  if (payment <= 0 || n <= 0) return 0;
  const i = rate / 12;
  if (i === 0) return payment * n;
  return (payment * (1 - Math.pow(1 + i, -n))) / i;
}

/**
 * Погасителен план по години.
 * extra: предсрочно погасяване всеки месец (вноската остава, срокът се скъсява).
 * shock: { year, rate } — от тази година лихвата става rate (плаваща лихва); вноската се преизчислява.
 */
export function schedule({ principal, rate, years, extra = 0, shock = null }) {
  const n = Math.round(years * 12);
  let bal = principal;
  let r = rate;
  let pay = annuity(principal, r, years);
  const rows = [];
  let totI = 0;
  let totP = 0;
  let months = 0;
  for (let m = 0; m < n && bal > 0.005; m++) {
    if (shock && m === (shock.year - 1) * 12 && shock.rate !== r) {
      r = shock.rate;
      pay = annuity(bal, r, (n - m) / 12);
    }
    const int = (bal * r) / 12;
    let prin = Math.min(bal, pay - int + extra);
    bal -= prin;
    totI += int;
    totP += prin;
    months = m + 1;
    const y = Math.floor(m / 12);
    if (!rows[y]) rows[y] = { year: y + 1, interest: 0, principal: 0, paid: 0, balance: 0, payment: pay };
    rows[y].interest += int;
    rows[y].principal += prin;
    rows[y].paid += int + prin;
    rows[y].balance = Math.max(0, bal);
  }
  return { payment: annuity(principal, rate, years), rows, interest: totI, paid: totI + totP, months };
}

// ---------- Такси при покупка ----------

/**
 * Нотариална такса за прехвърляне на имот (Тарифа за нотариалните такси към ЗННД, т. 1, пропорционална такса),
 * в евро след въвеждането на еврото по фиксирания курс. Без ДДС.
 * Скалата е от материалния интерес (по-голямото от цената и данъчната оценка).
 */
export const NOTARY_SCALE = [
  // [до (€), основа (€), процент над долната граница]
  [51.13, 15.34, 0],
  [511.29, 15.34, 0.015],
  [5112.92, 22.24, 0.013],
  [25564.59, 82.06, 0.008],
  [51129.19, 245.68, 0.005],
  [255645.94, 373.5, 0.002],
  [Infinity, 782.53, 0.001],
];
export const NOTARY_MAX = 3067.75; // 6 000 лв.
export function notaryFee(interest) {
  let lo = 0;
  for (const [hi, base, pct] of NOTARY_SCALE) {
    if (interest <= hi) return Math.min(NOTARY_MAX, interest <= 51.13 ? base : base + (interest - lo) * pct);
    lo = hi;
  }
  return NOTARY_MAX;
}

/**
 * Всички разходи при покупка.
 * p: { price, taxValue, localTax (дроб), broker (дроб, без ДДС), notaryVat (bool), loan, bankFeePct, valuation, newBuild }
 */
export function purchaseCosts(p) {
  const price = p.price;
  const base = Math.max(price, p.taxValue || 0);
  const items = [];
  const add = (key, label, v, note) => items.push({ key, label, v, note });
  add('tax', 'Местен данък за придобиване', base * p.localTax, `${(p.localTax * 100).toFixed(1).replace('.', ',')}% от цената (или от данъчната оценка, ако е по-висока). Плаща се на общината преди нотариуса.`);
  const nf = notaryFee(base) * (p.notaryVat === false ? 1 : 1.2);
  add('notary', 'Нотариус: акт за покупко-продажба', nf + 60, 'По тарифата, с 20% ДДС, плюс около €60 за удостоверения, скици и преписи.');
  add('reg', 'Вписване в Имотния регистър', Math.max(5.11, base * 0.001), '0,1% от материалния интерес.');
  if (p.broker > 0) add('broker', 'Брокер', price * p.broker * 1.2, `${(p.broker * 100).toFixed(1).replace('.', ',')}% плюс ДДС. Често се плаща от двете страни поотделно.`);
  if (p.loan > 0) {
    add('bank', 'Банка: оценка и разглеждане на искането', p.bankFees ?? 350, 'Оценка на имота около €150–400 и такса за разглеждане до около €100. Законът не позволява отделни такси за усвояване и управление на ипотечен кредит.');
    add('mortgage', 'Нотариус и вписване на ипотеката', notaryFee(p.loan) * 1.2 + Math.max(5.11, p.loan * 0.001), 'Приблизително: нотариална такса по същата скала върху сумата на кредита, с ДДС, и 0,1% за вписването.');
  }
  const total = items.reduce((s, x) => s + x.v, 0);
  return { items, total, pct: total / price };
}

// Местен данък при придобиване в 2026 г., ‰ от цената. Източник: наредбите на общините (виж изворите в страницата).
// Стойностите идват от страницата (CITIES); тук е само сметката.

// ---------- Купувам или наемам / пестя ----------

/**
 * Купувам или наемам, месец по месец. Каквото единият харчи по-малко, инвестира.
 * p: { price, down (дроб), costs (дроб от цената), rate, years, growth, rent, rentGrowth, invest, inflation,
 *      upkeep (дроб от цената на година: данък, застраховка, ремонти), sellCost (дроб), horizon }
 * Връща по години: имущество на купувача и на наемателя, в днешни пари (след инфлацията) и номинално.
 */
export function rentVsBuy(p) {
  const H = Math.round(p.horizon * 12);
  const loan = p.price * (1 - p.down);
  const pay = annuity(loan, p.rate, p.years);
  const mi = Math.pow(1 + p.invest, 1 / 12) - 1;
  const mg = Math.pow(1 + p.growth, 1 / 12) - 1;
  const mrg = Math.pow(1 + p.rentGrowth, 1 / 12) - 1;
  const mpi = Math.pow(1 + p.inflation, 1 / 12) - 1;
  let bal = loan;
  let value = p.price;
  let rent = p.rent;
  const upfront = p.price * p.down + p.price * p.costs;
  let renterPot = upfront; // наемателят влага първоначалната вноска и таксите
  let buyerPot = 0;
  let defl = 1;
  let paidInterest = 0;
  let paidRent = 0;
  let paidUpkeep = 0;
  // Веднага след покупката купувачът има жилището минус кредита и разходите по една бъдеща продажба;
  // таксите при покупката вече са платени. Наемателят има всичките пари, вложени.
  const start = p.price * (1 - p.sellCost) - loan;
  const rows = [{ year: 0, buyer: start, renter: renterPot, buyerReal: start, renterReal: renterPot }];
  let even = null;
  for (let m = 1; m <= H; m++) {
    const upkeep = (value * p.upkeep) / 12;
    let loanPay = 0;
    if (bal > 0.005) {
      const int = (bal * p.rate) / 12;
      const prin = Math.min(bal, pay - int);
      bal -= prin;
      paidInterest += int;
      loanPay = int + prin;
    }
    const buyerOut = loanPay + upkeep;
    const renterOut = rent;
    paidRent += rent;
    paidUpkeep += upkeep;
    renterPot *= 1 + mi;
    buyerPot *= 1 + mi;
    if (buyerOut > renterOut) renterPot += buyerOut - renterOut;
    else buyerPot += renterOut - buyerOut;
    value *= 1 + mg;
    rent *= 1 + mrg;
    defl *= 1 + mpi;
    if (m % 12 === 0) {
      const buyer = value * (1 - p.sellCost) - bal + buyerPot;
      const renter = renterPot;
      rows.push({ year: m / 12, buyer, renter, buyerReal: buyer / defl, renterReal: renter / defl, value, balance: bal, rent });
      if (even == null && buyer >= renter) even = m / 12;
    }
  }
  const last = rows[rows.length - 1];
  return { rows, payment: pay, even, last, paidInterest, paidRent, paidUpkeep, upfront };
}

/**
 * Пестя за жилище: колко години трябват, за да събера първоначалната вноска (и таксите),
 * когато жилището поскъпва. Връща null, ако цената бяга по-бързо, отколкото спестявам.
 * p: { price, have, monthly, saveGrowth (ръст на спестяването годишно), deposit (лихва), growth, need (дроб от цената) }
 */
export function yearsToSave(p) {
  let pot = p.have;
  let price = p.price;
  let monthly = p.monthly;
  const goal = p.needAt || ((price) => price * p.need); // needAt: точната цел при дадена цена (с таксите)
  const md = Math.pow(1 + p.deposit, 1 / 12) - 1;
  const mg = Math.pow(1 + p.growth, 1 / 12) - 1;
  // По точка за всеки месец, за да е равномерна оста на графиката.
  const path = [{ month: 0, pot, need: goal(price), price }];
  if (pot >= goal(price)) return { months: 0, price, pot, path };
  for (let m = 1; m <= 50 * 12; m++) {
    pot = pot * (1 + md) + monthly;
    price *= 1 + mg;
    if (m % 12 === 0) monthly *= 1 + p.saveGrowth;
    path.push({ month: m, pot, need: goal(price), price });
    if (pot >= goal(price)) return { months: m, price, pot, path };
  }
  return { months: null, price, pot, path };
}

/**
 * Купувам за инвестиция или държа парите другаде: доходност от наем и поскъпване срещу алтернатива.
 * p: { price, costs, rent (месечен), vacancy (месеци празно в годината), upkeep (дроб на година), growth, rentGrowth,
 *      alt (годишна доходност на алтернативата), inflation, years, tax (данък върху наема, ефективен) }
 */
export function investVsAlt(p) {
  const cash = p.price * (1 + p.costs);
  let value = p.price;
  let rent = p.rent;
  let pot = 0; // наемите, вложени при същата доходност като алтернативата
  let alt = cash;
  const rows = [];
  for (let y = 1; y <= p.years; y++) {
    const gross = rent * (12 - p.vacancy);
    const net = gross - gross * p.tax - value * p.upkeep;
    pot = pot * (1 + p.alt) + net;
    value *= 1 + p.growth;
    rent *= 1 + p.rentGrowth;
    alt *= 1 + p.alt;
    const defl = Math.pow(1 + p.inflation, y);
    rows.push({ year: y, prop: value * 0.97 + pot, alt, propReal: (value * 0.97 + pot) / defl, altReal: alt / defl, net });
  }
  const gy = (p.rent * 12) / p.price;
  const ny = (p.rent * (12 - p.vacancy) * (1 - p.tax) - p.price * p.upkeep) / cash;
  return { rows, cash, grossYield: gy, netYield: ny };
}

/** Данък върху наема на физическо лице: 10% от наема минус 10% нормативно признати разходи. */
export function rentTax(monthlyRent) {
  const year = monthlyRent * 12;
  const base = year * 0.9;
  const tax = base * 0.1;
  return { year, base, tax, effective: year ? tax / year : 0, net: year - tax };
}

/** Колко години, ако всичките пари отиват за жилището (цена ÷ годишен доход). */
export const priceToIncome = (price, yearlyIncome) => price / yearlyIncome;

/**
 * Пенсия и наем: колко пари трябват на 65, за да покриват наема до края на живота,
 * ако парите носят реална доходност realReturn, а наемът расте реално с realRentGrowth.
 */
export function rentCapital({ rent, years, realReturn, realRentGrowth }) {
  let need = 0;
  for (let y = 0; y < years; y++) need += (rent * 12 * Math.pow(1 + realRentGrowth, y)) / Math.pow(1 + realReturn, y);
  return need;
}
