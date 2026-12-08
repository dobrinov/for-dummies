// Проверки на блога: анализи, нови страници и блоковете „Разкрий“. Пускане: npm test
import { registerHooks } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', source: 'export default "";', shortCircuit: true };
    return next(url, context);
  },
});

const { PAGES } = await import('../src/pages/index.js');
const { ARTICLES, TOPICS, showDate } = await import('../src/articles.js');
const { DATA_TABS } = await import('../src/pages/data.js');
const { years, zoom, live, metricRow } = await import('../src/lib/bn.js');

const fresh = () => ({ route: 'home', year: null, region: null, metric: {}, mapMetric: {}, real: true, ui: {}, navOpen: false });

test('всеки анализ има тема, дата, заглавие и адрес', () => {
  const ids = new Set();
  for (const a of ARTICLES) {
    assert.ok(!ids.has(a.id), `повторен id ${a.id}`);
    ids.add(a.id);
    assert.ok(TOPICS.some((t) => t.id === a.topic), `${a.id}: непозната тема`);
    assert.match(a.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(a.title && a.dek && a.big, a.id);
    if (a.href.startsWith('#/')) assert.ok(PAGES[a.href.slice(2)], `${a.id}: няма страница ${a.href}`);
    else assert.match(a.href, /^\.\/[\w-]+\.html$/);
  }
  const dates = ARTICLES.map((a) => a.date);
  assert.deepEqual(dates, [...dates].sort().reverse(), 'най-новите първи');
  assert.equal(showDate('2026-11-06'), '6 ноември 2026');
});

test('новите страници се рисуват', () => {
  for (const id of ['home', 'data', 'budget-2027', 'taxes-2027', 'spravochnik', 'why']) {
    const html = PAGES[id].render(fresh());
    assert.ok(html.length > 500, id);
    assert.ok(!html.includes('undefined') && !html.includes('NaN'), `${id}: undefined/NaN в HTML`);
  }
});

test('филтърът по тема показва само тези анализи', () => {
  const s = fresh();
  s.ui.home = { topic: 'sofia' };
  const html = PAGES.home.render(s);
  const shelf = html.slice(html.indexOf('class="d-shelf"'));
  for (const a of ARTICLES) assert.equal(shelf.includes(`d-book-title">${a.title}<`), a.topic === 'sofia', a.id);
});

test('всеки раздел в „Данни“ се рисува без грешки', () => {
  for (let i = 0; i < DATA_TABS.length; i++) {
    const s = fresh();
    s.ui.data = { tab: i };
    const html = PAGES.data.render(s);
    assert.ok(!html.includes('NaN') && !html.includes('undefined'), DATA_TABS[i].label);
  }
});

test('бюджет 2027: разбивките събират приходите и разходите', async () => {
  const { B2027 } = await import('../src/pages/budget2027.js');
  const html = PAGES['budget-2027'].render(fresh());
  assert.ok(html.includes('€56,76 млрд.') && html.includes('€50,76 млрд.'));
  assert.equal(Math.round((B2027.spending - B2027.revenue) / 100) * 100, B2027.deficit);
});

test('блоковете: години, зум, живо число, показател', () => {
  const y = years({ points: [{ year: 2024, value: -3 }, { year: 2025, value: null }, { year: 2026, value: 1, plan: true }], show: String, ref: { value: -3, label: 'таван' } });
  assert.ok(y.includes('is-plan') && y.includes('is-empty') && y.includes('таван'));
  const z = zoom({ tree: { label: 'Всичко', kids: [{ label: 'А', value: 3, kids: [{ label: 'А1', value: 3 }] }, { label: 'Б', value: 1 }] }, show: String });
  assert.ok(z.includes('data-path="0"') && z.includes('aria-disabled="true"'));
  assert.ok(live({ text: '1', tip: 'т', panel: 'p1' }).includes('aria-controls="p1"'));
  assert.equal(metricRow({ label: 'x', src: 's', years: [1, 2], values: [null, null], show: String }), '');
});

test('данъци 2027: четирите заплати, дялът и годините', async () => {
  const { payslip, PERSONAS, EE, ER, YRS, MIN_BY_YEAR, CAP_BY_YEAR } = await import('../src/pages/taxes2027.js');
  assert.equal(Math.round(EE * 100), 1378);
  assert.equal(Math.round(ER * 100), 1892);
  const min27 = payslip(660, 2400);
  assert.equal(min27.net.toFixed(2), '512.14');
  assert.equal(((min27.take / min27.cost) * 100).toFixed(1), '34.7');
  // Над тавана осигуровките спират да растат.
  assert.equal(payslip(4000, 2400).ee.toFixed(2), payslip(2400, 2400).ee.toFixed(2));
  assert.equal(PERSONAS.length, 4);
  assert.equal(MIN_BY_YEAR.length, YRS.length);
  assert.equal(CAP_BY_YEAR.length, YRS.length);
  // Плъзгачът: всяка заплата и година, месечно и годишно, рисува се без NaN.
  for (const year of [2026, 2027]) for (const gross of [100, 620.2, 1400, 2400, 4000, 99999]) for (const yearly of [false, true]) {
    const s = fresh();
    s.ui['taxes-2027'] = { gross, year, yearly };
    const html = PAGES['taxes-2027'].render(s);
    assert.ok(!html.includes('NaN') && !html.includes('undefined'), `${year} ${gross}`);
    assert.ok(html.includes('type="range"') && html.includes('Пищов'));
  }
  const { calcState, GROSS_MAX } = await import('../src/pages/taxes2027.js');
  const st = (gross, year) => { const s = fresh(); s.ui['taxes-2027'] = { gross, year }; return calcState(s); };
  assert.equal(st(100, 2027).gross, 660, 'не под минималната');
  assert.equal(st(99999, 2027).gross, GROSS_MAX, 'не над края на плъзгача');
});

test('справочник: всички показатели, теми, търсене и стари адреси', async () => {
  const { indicators, THEMES } = await import('../src/pages/reference.js');
  const { DATA_TABS } = await import('../src/pages/data.js');
  const all = indicators();
  assert.equal(all.length, DATA_TABS.reduce((n, t) => n + t.page.order.length, 0), 'нито един показател не е изгубен');
  for (const t of DATA_TABS) assert.ok(THEMES.some((x) => x.tabs.includes(t.label)), `${t.label} няма тема`);
  for (const tema of [null, ...THEMES.map((t) => t.id)]) {
    const s = fresh();
    s.tema = tema;
    const html = PAGES.spravochnik.render(s);
    assert.ok(!html.includes('NaN') && !html.includes('undefined'), String(tema));
  }
  const s = fresh();
  s.ui.spravochnik = { q: 'няма-такъв-показател' };
  assert.match(PAGES.spravochnik.render(s), /data-empty>/, 'празното търсене показва съобщение');
});
