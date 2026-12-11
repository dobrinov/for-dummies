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
  for (const id of ['home', 'data', 'taxes-2027', 'spravochnik', 'why']) {
    const html = PAGES[id].render(fresh());
    assert.ok(html.length > 500, id);
    assert.ok(!html.includes('undefined') && !html.includes('NaN'), `${id}: undefined/NaN в HTML`);
  }
});

test('филтърът по тема показва само тези анализи', () => {
  const s = fresh();
  s.ui.home = { topic: 'sofia' };
  const html = PAGES.home.render(s);
  const list = html.slice(html.indexOf('id="g-list"'));
  for (const a of ARTICLES) assert.equal(list.includes(`g-row-title">${a.title} `), a.topic === 'sofia', a.id);
});

test('началото: търсене, подредба и тема от адреса', async () => {
  const { search, listFor } = await import('../src/pages/home.js');
  assert.deepEqual(search('кмет').map((a) => a.id), ['sofia-mayors']);
  assert.equal(search('').length, ARTICLES.length);
  const az = listFor({ sort: 'az' }).map((a) => a.title);
  assert.deepEqual(az, [...az].sort((a, b) => a.localeCompare(b, 'bg')));
  const s = fresh();
  s.tema = 'taxes';
  const html = PAGES.home.render(s);
  assert.ok(html.includes('data-topic="taxes" aria-pressed="true"'));
});

test('всеки наръчник има рамка: лента назад, край и следващ', async () => {
  const { guideBar, guideEnd, siteFooter } = await import('../src/components/chrome.js');
  const { nextArticle } = await import('../src/articles.js');
  for (const a of ARTICLES) {
    const bar = guideBar(a, { standalone: !a.href.startsWith('#/') });
    assert.ok(bar.includes('Всички наръчници') && bar.includes('class="g-back"'), a.id);
    const end = guideEnd(a);
    const next = nextArticle(a);
    assert.ok(next && next.id !== a.id && end.includes(next.title), a.id);
  }
  assert.ok(guideBar(ARTICLES[0], { standalone: true }).includes('href="./"'));
  assert.ok(siteFooter().includes('./feed.xml'));
});

test('„for dummies“ никога не е в наклонен Rubik', () => {
  for (const id of ['home', 'taxes-2027', 'why']) {
    const html = PAGES[id].render(fresh());
    assert.ok(!/<i[^>]*>\s*for dummies/i.test(html), id);
  }
});

test('всеки раздел в „Данни“ се рисува без грешки', () => {
  for (let i = 0; i < DATA_TABS.length; i++) {
    const s = fresh();
    s.ui.data = { tab: i };
    const html = PAGES.data.render(s);
    assert.ok(!html.includes('NaN') && !html.includes('undefined'), DATA_TABS[i].label);
  }
});

test('бюджет 2027: дефицитът е разликата между разходите и приходите', async () => {
  const { B2027 } = await import('../src/data/budget2027.js');
  assert.ok(!PAGES['budget-2027'], 'резюмето в приложението е премахнато: наръчникът е един');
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

// Всеки наръчник има собствени og: заглавие, описание и картинка.
test('every article has its own og: title, description and image', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { sharePages, withMeta, SITE } = await import('../scripts/share-pages.mjs');
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const og = (html, key) => (html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`)) || [])[1];
  const pages = sharePages(ARTICLES);
  const seen = new Set();
  for (const a of ARTICLES) {
    let html;
    let file;
    if (a.href.startsWith('#/')) {
      const p = pages.find((x) => x.route === a.href.slice(2));
      assert.ok(p, `${a.id}: няма share/og в articles.js`);
      file = p.file;
      html = withMeta(index, p);
      assert.match(html, new RegExp(`replaceState\\(null, '', '#/${p.route}'\\)`));
    } else {
      file = a.href.replace('./', '');
      html = readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8');
    }
    for (const key of ['og:title', 'og:description', 'og:image', 'og:image:alt', 'twitter:image']) {
      assert.ok(og(html, key), `${a.id}: няма ${key}`);
      assert.notEqual(og(html, key), og(index, key), `${a.id}: ${key} е като на началната страница`);
    }
    assert.ok(og(html, 'og:title').includes('for dummies'), `${a.id}: заглавието трябва да е „… for dummies“`);
    assert.equal(og(html, 'og:url'), SITE + file);
    const img = og(html, 'og:image');
    assert.ok(img.startsWith(SITE));
    assert.ok(existsSync(new URL(`../public/${img.slice(SITE.length)}`, import.meta.url)), `${a.id}: липсва ${img}`);
    assert.ok(!seen.has(img), `${a.id}: картинката се повтаря`);
    seen.add(img);
  }
});

test('address bar moves to the guide share page and back', async () => {
  const { shareUrl } = await import('../src/lib/share.js');
  const base = '/stuff-for-dummies/';
  assert.equal(shareUrl(base, '#/taxes-2027', 'taxes-2027'), base + 'taxes-2027-for-dummies.html#/taxes-2027');
  assert.equal(shareUrl(base + 'taxes-2027-for-dummies.html', '#/taxes-2027', 'taxes-2027'), null);
  assert.equal(shareUrl(base + 'taxes-2027-for-dummies.html', '#/spravochnik', 'spravochnik'), base + '#/spravochnik');
  assert.equal(shareUrl(base, '#/spravochnik', 'spravochnik'), null);
  assert.equal(shareUrl(base + 'index.html', '#/', 'home'), null);
  assert.equal(shareUrl(base, '#/admin', 'admin'), base + 'state-pay-for-dummies.html#/admin');
});

test('taxes bars have a floating tooltip on every piece', () => {
  const html = PAGES["taxes-2027"].render(fresh());
  const pieces = html.match(/class="tx-seg"[^>]*data-tt="[^"]+"[^>]*data-tv="[^"]+"/g) || [];
  assert.ok(pieces.length >= 9, `${pieces.length} парчета с подсказка`);
  assert.equal((html.match(/class="bn-float"/g) || []).length, 4); // заплата, фирма, кой плаща, по години
});

test('company owner: every euro the clients pay is accounted for', async () => {
  const { bizCalc, asSalary, VAT_TH } = await import('../src/pages/taxesBiz.js');
  for (const clients of ['firms', 'people']) {
    for (const vat of [false, true]) {
      for (const rev of [5000, 40000, 59000, 61000, 200000]) {
        for (const costs of [0, 20, 80]) {
          const r = bizCalc({ year: 2027, rev, costs, clients, vat });
          const sum = r.supNet + r.vatToState + r.cit + r.div + r.ins + r.you;
          assert.ok(Math.abs(sum - r.pay) < 1e-6, `${clients} ${vat} ${rev} ${costs}`);
          assert.equal(r.reg, vat || rev > VAT_TH[2027]);
        }
      }
    }
  }
  // Без ДДС, €40 000 продажби, 20% разходи: 10% печалба, 5% дивидент, 27,8% от €660 × 12.
  const r = bizCalc({ year: 2027, rev: 40000, costs: 20, clients: 'firms', vat: false });
  assert.equal(Math.round(r.take), 8175);
  assert.equal(r.share.toFixed(1), '24.5');
  // С клиенти фирми ДДС-то не е тежест; с клиенти хора е 1/6 от цената.
  assert.equal(bizCalc({ year: 2027, rev: 40000, costs: 0, clients: 'firms', vat: true }).vatToState, 0);
  assert.ok(Math.abs(bizCalc({ year: 2027, rev: 30000, costs: 0, clients: 'people', vat: true }).vatToState - 6000) < 1e-9);
  // Над прага регистрацията е задължителна: €51 130 през 2026 г., €60 000 през 2027 г.
  assert.equal(bizCalc({ year: 2026, rev: 55000, costs: 0, clients: 'firms', vat: false }).reg, true);
  assert.equal(bizCalc({ year: 2027, rev: 55000, costs: 0, clients: 'firms', vat: false }).reg, false);
  // Заплата със същата цена на труда: до тавана 34,7%.
  assert.equal(asSalary(12 * 1000, 2027).share.toFixed(1), '34.7');
});

test('taxes page: chapters in order, company calculator and history chart', () => {
  const s = fresh();
  const html = PAGES['taxes-2027'].render(s);
  const order = ['Ако сте на заплата', 'Ако имате фирма', 'Заплата или фирма?', 'По години', 'Кой плаща', 'Колко се събира и къде отива', 'Пищов'];
  let at = -1;
  for (const t of order) {
    const i = html.indexOf(`<h2>${t}</h2>`);
    assert.ok(i > at, `${t} е на място`);
    at = i;
  }
  assert.match(html, /data-input="biz-rev"/);
  assert.match(html, /class="tx-hc-dot"[^>]*data-tt=/);
  // Над прага бутонът „Не“ за ДДС е заключен.
  s.ui['taxes-biz'] = { rev: 70000 };
  assert.match(PAGES['taxes-2027'].render(s), /data-action="biz-vat" data-on="0" aria-pressed="false" disabled/);
});

test('RSS: запис за всеки наръчник и всяко издание, с пълни адреси', async () => {
  const { feedItems, buildFeed, rfc822 } = await import('../scripts/guide-assets.mjs');
  const items = feedItems(ARTICLES);
  const editions = ARTICLES.reduce((n, a) => n + ((a.history && a.history.length) || 1), 0);
  assert.equal(items.length, editions);
  assert.equal(new Set(items.map((i) => i.guid)).size, items.length);
  for (const i of items) assert.match(i.link, /^https:\/\/dobrinov\.github\.io\/stuff-for-dummies\/[\w-]+\.html$/);
  assert.equal(rfc822('2026-12-11'), 'Fri, 11 Dec 2026 08:00:00 GMT');
  const xml = buildFeed(ARTICLES);
  assert.ok(xml.startsWith('<?xml') && xml.includes('<rss version="2.0"') && !xml.includes('undefined'));
});

test('самостоятелните наръчници ползват общата рамка', async () => {
  const { readFileSync } = await import('node:fs');
  for (const a of ARTICLES.filter((x) => !x.href.startsWith('#/'))) {
    const html = readFileSync(new URL('../public/' + a.href.slice(2), import.meta.url), 'utf8');
    assert.ok(html.includes(`<body data-guide="${a.id}"`), `${a.id}: data-guide`);
    assert.ok(html.includes('href="./guide.css"') && html.includes('src="./guide.js"'), `${a.id}: guide.css/js`);
    assert.ok(html.includes('application/rss+xml'), `${a.id}: RSS`);
    assert.ok(!html.includes('← stuff for dummies'), `${a.id}: своя връзка назад`);
  }
});

