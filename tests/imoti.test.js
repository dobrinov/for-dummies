// Проверки на „Имоти for dummies“: сметките на калкулаторите и данните. Пускане: npm test
import test from 'node:test';
import assert from 'node:assert/strict';

const C = await import('../public/imoti/calc.js');
const D = await import('../public/imoti/data.js');

test('вноска и кредит: анюитетът и обратната сметка съвпадат', () => {
  // €120 000 за 30 години при 2,43% (примерът на БНБ/НСИ) → €469,79.
  assert.equal(C.annuity(120000, 0.0243, 30).toFixed(2), '469.79');
  assert.equal(C.annuity(120000, 0, 10).toFixed(2), '1000.00');
  assert.equal(Math.round(C.principalFor(C.annuity(150000, 0.03, 25), 0.03, 25)), 150000);
});

test('погасителен план: изплаща кредита, предсрочното погасяване спестява лихви', () => {
  const base = C.schedule({ principal: 100000, rate: 0.03, years: 20 });
  assert.equal(base.rows.length, 20);
  assert.ok(base.rows[19].balance < 0.01);
  assert.equal(Math.round(base.paid - base.interest), 100000);
  const extra = C.schedule({ principal: 100000, rate: 0.03, years: 20, extra: 200 });
  assert.ok(extra.months < 240 && extra.interest < base.interest);
  const shock = C.schedule({ principal: 100000, rate: 0.03, years: 20, shock: { year: 6, rate: 0.05 } });
  assert.ok(shock.rows[5].payment > base.payment && shock.interest > base.interest);
});

test('нотариална такса: скалата в евро е непрекъсната и с таван', () => {
  assert.equal(C.notaryFee(150000).toFixed(2), '571.24');
  for (const [hi] of C.NOTARY_SCALE.slice(0, -1)) assert.ok(Math.abs(C.notaryFee(hi + 1e-6) - C.notaryFee(hi)) < 0.01, `скок при ${hi}`);
  assert.equal(C.notaryFee(1e8), C.NOTARY_MAX);
});

test('такси при покупка: €150 000 в София без брокер и кредит', () => {
  const r = C.purchaseCosts({ price: 150000, localTax: 0.03, broker: 0, loan: 0 });
  const by = Object.fromEntries(r.items.map((x) => [x.key, x.v]));
  assert.equal(by.tax, 4500);
  assert.equal(by.reg, 150);
  assert.equal((by.notary - 60).toFixed(2), '685.49');
  // Данъчната оценка над цената вдига основата.
  assert.equal(C.purchaseCosts({ price: 50000, taxValue: 60000, localTax: 0.03, broker: 0, loan: 0 }).items[0].v, 1800);
});

test('купувам или наемам: без поскъпване и при скъп имот наемът печели', () => {
  const p = { price: 200000, down: 0.2, costs: 0.065, rate: 0.03, years: 30, growth: 0, rent: 500, rentGrowth: 0.02, invest: 0.05, inflation: 0.03, upkeep: 0.01, sellCost: 0.03, horizon: 15 };
  const r = C.rentVsBuy(p);
  assert.equal(r.rows.length, 16);
  assert.ok(r.last.renter > r.last.buyer);
  const up = C.rentVsBuy({ ...p, growth: 0.06 });
  assert.ok(up.last.buyer > up.last.renter && up.even != null);
});

test('пестя за жилище: целта бяга, ако цената расте по-бързо', () => {
  assert.equal(C.yearsToSave({ price: 300000, have: 0, monthly: 100, saveGrowth: 0, deposit: 0.01, growth: 0.08, need: 1 }).months, null);
  const ok = C.yearsToSave({ price: 100000, have: 20000, monthly: 1000, saveGrowth: 0, deposit: 0, growth: 0, need: 0.27 });
  assert.equal(ok.months, 7);
  assert.equal(ok.path.length, 8);
  assert.equal(C.yearsToSave({ price: 100, have: 50, monthly: 0, saveGrowth: 0, deposit: 0, growth: 0, need: 0.27 }).months, 0);
});

test('данък върху наема е 9% от брутния наем', () => {
  assert.equal(C.rentTax(500).tax.toFixed(2), '540.00');
  assert.equal(C.rentTax(500).effective.toFixed(2), '0.09');
});

test('данните: редовете са с еднаква дължина', () => {
  assert.equal(D.HPI.length, D.HPI_YEARS.length);
  assert.equal(D.HICP.length, D.HPI_YEARS.length);
  assert.equal(D.PERMITS.length, D.BUILD_YEARS.length);
  assert.equal(D.COMPLETED.length, D.BUILD_YEARS.length);
  assert.equal(D.DEALS_BG.length, D.DEAL_YEARS.length);
  assert.equal(D.MORTGAGE_RATE.length, D.RATE_YEARS.length);
  for (const c of D.CITIES) {
    assert.equal(c.nsi.length, 6, c.name);
    assert.equal(c.idx.length, 11, c.name);
    assert.equal(c.deals.length, D.DEAL_YEARS.length, c.name);
    const p = D.cityPrice(c);
    assert.equal(p.values.length, p.years.length, c.name);
    assert.ok(p.values.every((v) => v > 300 && v < 4000), c.name);
  }
  // Оценката за София 2026 Q2 е близо до медианата на обявите.
  const sofia = D.cityPrice(D.CITIES[0]);
  assert.ok(Math.abs(sofia.values.at(-1) / D.CITIES[0].ask - 1) < 0.05);
});
