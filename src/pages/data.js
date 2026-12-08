// Данни: всички показатели от разделите като редове — последна стойност и посока,
// а с клик — цялата редица по години. Подробностите остават в самите раздели.
import { YEARS, esc, showValue } from '../lib/format.js';
import { metricRow } from '../lib/bn.js';
import { hashFor } from '../lib/state.js';
import population from './population.js';
import income from './income.js';
import health from './health.js';
import economy from './economy.js';
import budget from './budget.js';
import taxes from './taxes.js';
import admin from './admin.js';
import security from './security.js';
import justice from './justice.js';
import energy from './energy.js';

export const DATA_TABS = [
  { label: 'Население', page: population },
  { label: 'Доходи', page: income },
  { label: 'Здраве и образование', page: health },
  { label: 'Икономика', page: economy },
  { label: 'Бюджет и дълг', page: budget },
  { label: 'Данъци', page: taxes },
  { label: 'Администрация', page: admin },
  { label: 'Сигурност', page: security },
  { label: 'Правосъдие', page: justice },
  { label: 'Енергетика', page: energy },
].filter((t) => t.page.metrics);

export default {
  id: 'data',
  docTitle: 'Данни',
  render(state) {
    const ui = (state.ui.data ||= { tab: 0 });
    const tab = DATA_TABS[ui.tab] || DATA_TABS[0];
    const { page } = tab;
    const rows = page.order.map((key) => {
      const m = page.metrics[key];
      return metricRow({
        label: m.label, src: m.source, years: YEARS, values: m.values, eu: m.eu || null,
        show: (v) => showValue(m, v), href: hashFor(page.id),
      });
    }).join('');
    return `
    <div class="blog" style="gap:32px">
      <div class="stack">
        <h1>Данни</h1>
        <p class="lead">Последната стойност и посоката от ${YEARS[0]} г. Кликнете ред за цялата редица по години и сравнение с ЕС.</p>
      </div>
      <div class="tabs" role="tablist" aria-label="Тема">
        ${DATA_TABS.map((t, i) => `<button type="button" role="tab" aria-selected="${t === tab}" data-action="data-tab" data-tab="${i}">${esc(t.label)}</button>`).join('')}
      </div>
      <div role="tabpanel">${rows}</div>
      <p class="bn-src">Карта по области, избор на година и методика — в <a href="${hashFor(page.id)}">раздел „${esc(tab.label)}“</a>.</p>
    </div>`;
  },
  actions: {
    'data-tab': (el, { state, update }) => update({ ui: { ...state.ui, data: { tab: Number(el.dataset.tab) } } }),
  },
};
