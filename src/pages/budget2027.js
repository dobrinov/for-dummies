// Анализ: Бюджет 2027 — къде отиват парите. Блоковете „Разкрий“ върху проектобюджета.
import { fmt, esc } from '../lib/format.js';
import { live, zoom, years } from '../lib/bn.js';
import { BAL_PCT } from './budget.js';

// Министерство на финансите, законопроект за бюджет 2027, табл. II-5 (ЕСС 2010), млн. €.
export const B2027 = {
  revenue: 50764.1,
  spending: 56760.0,
  deficit: 6000,
  deficitPct: 4.2,
  balance2026: -5.0,
  balance2027: -4.2,
};

const TREE = {
  label: 'Бюджет 2027', rows: true,
  gap: { show: '€6,00 млрд.', note: 'Дефицит · 4,2% от БВП, покрива се с нов дълг' },
  kids: [
    { label: 'Приходи', value: B2027.revenue, kids: [
      { label: 'ДДС, акцизи и мита', value: 19443.6 },
      { label: 'Осигуровки', value: 12982.9 },
      { label: 'Данъци върху доходи и печалби', value: 9996.4, kids: [
        { label: 'От хора', value: 5204.6 },
        { label: 'От фирми', value: 4791.8 },
      ] },
      { label: 'Такси, продажби, дивиденти', value: 6686.2 },
      { label: 'Европейски пари за инвестиции', value: 1655.0 },
    ] },
    { label: 'Разходи', value: B2027.spending, kids: [
      { label: 'Пенсии, помощи и обезщетения', value: 17665.0 },
      { label: 'Заплати и осигуровки в държавния сектор', value: 15518.6 },
      { label: 'Ток, горива, консумативи и услуги', value: 6874.4 },
      { label: 'Инвестиции', value: 5692.5 },
      { label: 'Лекари, болници и лекарства', value: 4388.8 },
      { label: 'Субсидии', value: 2333.6 },
      { label: 'Други текущи плащания', value: 2287.3 },
      { label: 'Лихви по дълга', value: 1577.3 },
      { label: 'Други капиталови разходи', value: 422.5 },
    ] },
  ],
};

const bn = (m) => '€' + fmt(m / 1000, 2) + ' млрд.';
const pct = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), 1) + '%';

export default {
  id: 'budget-2027',
  docTitle: 'Бюджет 2027: къде отиват парите',
  render() {
    const z = zoom({
      tree: TREE, show: bn, rootVal: '€6,00 млрд.', rootNote: 'не стигат · горе приходите, долу разходите',
      caption: 'Сектор „Държавно управление“, ЕСС 2010. <a href="#src">[1]</a>',
    });
    const zoomId = z.match(/id="([^"]+)"/)[1];
    const points = BAL_PCT.map((v, i) => ({ year: 2015 + i, value: v }))
      .concat([{ year: 2026, value: B2027.balance2026, plan: true }, { year: 2027, value: B2027.balance2027, plan: true }]);
    const balance = years({
      points, show: pct, ref: { value: -3, label: '−3% таван на ЕС' }, height: 200,
      note: (p) => (p.value < -3 ? 'над тавана на ЕС' : p.value < 0 ? 'дефицит' : 'излишък'),
      caption: 'Салдо, % от БВП. 2015–2025: НСИ; 2026–2027: проектобюджет (щриховано). <a href="#src">[1]</a> <a href="#src">[2]</a>',
    });
    return `
    <article class="article">
      <p class="kicker">Бюджет · по проекта от 6 ноември 2026 г.</p>
      <h1>Бюджет 2027: къде отиват парите</h1>
      <p class="lead">Едно число на абзац. Посочете подчертаните числа за обяснение, кликнете за графика.</p>

      <div class="keynums">
        <div><strong class="num">${esc(bn(B2027.revenue).replace(' млрд.', ''))}</strong><span>млрд. приходи</span></div>
        <div><strong class="num">${esc(bn(B2027.spending).replace(' млрд.', ''))}</strong><span>млрд. разходи</span></div>
        <div><strong class="num">${fmt(B2027.deficitPct, 1)}%</strong><span>дефицит, таван 3%</span></div>
      </div>

      <h2>Къде отиват парите</h2>
      <p class="body">Държавата ще похарчи ${live({ text: bn(B2027.spending), tip: '40,2% от БВП. Кликнете — графиката отдолу влиза в разходите.', zoom: { id: zoomId, path: [1] } })},
        а ще събере ${live({ text: bn(B2027.revenue), tip: '35,9% от БВП. Кликнете — графиката отдолу влиза в приходите.', zoom: { id: zoomId, path: [0] } })}.
        Посочете блок, за да прочетете стойността. Кликнете, за да влезете вътре.</p>
      ${z}

      <h2>Всяка година на минус от 2020 г.</h2>
      <p class="body">От 2020 г. насам държавата харчи повече, отколкото събира. През 2027 г. дефицитът трябва да падне до 4,2% от БВП, но остава над тавана от 3%, затова от юли 2026 г. срещу България тече процедура при прекомерен дефицит. Посочете година.</p>
      ${balance}

      <p class="body">Дупката се покрива с нов дълг. Лихвите по него растат с 35,6% за една година, до €1,58 млрд. Дългът на държавата расте от €25,0 млрд. в края на 2024 г. до €40,6 млрд. в края на 2026 г. <a href="#src">[1]</a></p>
      <p class="body">Всички подробности — новите данъци, мерките и речникът — са в <a href="./budget-2027-for-dummies.html">„Бюджет 2027 for dummies“</a>.</p>

      <section id="src" class="refs" aria-labelledby="src-h">
        <h2 id="src-h" class="kicker">Източници</h2>
        <ol>
          <li>Министерство на финансите, законопроект за държавния бюджет за 2027 г. и мотиви, табл. II-5, публикувани на 6.11.2026 г.</li>
          <li>НСИ, дефицит и дълг на сектор „Държавно управление“, окончателни данни, 2015–2025 г.</li>
        </ol>
      </section>
    </article>`;
  },
};
