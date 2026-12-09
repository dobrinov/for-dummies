// „Разкрий“ — блокове за инфографики, които показват малко и разкриват повече.
//
// Нива: 0 — едно число; 1 — посочване (подсказка или ред за отчитане);
// 2 — клик (разбивка, редица по години); 3+ — навътре, докато има данни.
//
// Всеки блок е функция, която връща HTML низ. Поведението (hover, клик, зум)
// се закача веднъж с initBn() чрез делегирани слушатели, така че блоковете
// работят и след всяко прерисуване на страницата, без да я прерисуват.
import { fmt, esc } from './format.js';

let seq = 0;
const uid = (p) => `${p}-${++seq}`;

/* ── Ред за отчитане ───────────────────────────────────────────────────────
 * Обвивка .bn-scope с .bn-read-val и .bn-read-note. Елемент вътре с
 * data-rv (стойност) и data-rn (бележка) ги сменя при посочване или фокус;
 * при излизане от обвивката се връщат стойностите по подразбиране.
 */
function readout(val, note) {
  return `<div class="bn-read" aria-live="polite"><strong class="bn-read-val num">${esc(val)}</strong><span class="bn-read-note">${esc(note)}</span></div>`;
}
const rv = (val, note) => `data-rv="${esc(val)}" data-rn="${esc(note)}"`;

/* ── Ивица: едно число като лента със сравнителна черта ──────────────────── */
/**
 * items: [{ big, label, src, value, max, mark?, more, href, tick? }]
 * tick: 'white' | 'green' | 'red' — тънка черта от знамето вляво (по желание).
 */
export function stripes(items) {
  return `<ul class="bn-stripes">${items.map((s) => {
    const w = Math.max(0, Math.min(100, (s.value / s.max) * 100));
    const m = s.mark == null ? null : Math.max(0, Math.min(100, (s.mark / s.max) * 100));
    return `<li><a class="bn-stripe" href="${esc(s.href)}">
      <span class="bn-stripe-tick${s.tick ? ' is-' + s.tick : ''}" aria-hidden="true"></span>
      <span class="bn-stripe-body">
        <span class="bn-stripe-top">
          <span class="bn-stripe-num"><strong class="num">${esc(s.big)}</strong><span>${esc(s.label)}</span></span>
          <span class="bn-src">${esc(s.src)}</span>
        </span>
        <span class="bn-stripe-bar" aria-hidden="true"><span style="width:${w.toFixed(1)}%"></span>${m == null ? '' : `<i style="left:${m.toFixed(1)}%"></i>`}</span>
        <span class="bn-stripe-more">${esc(s.more)} <span class="bn-go">Към анализа →</span></span>
      </span>
    </a></li>`;
  }).join('')}</ul>`;
}

/* ── Живо число в текста ─────────────────────────────────────────────────── */
/**
 * Число в изречение: подсказка при посочване, действие при клик.
 * opts: { text, tip, panel? (id на скрит блок, който кликът отваря),
 *         zoom? { id, path: [индекси] } (кликът води блок със зум до този възел) }
 * На телефон първото докосване показва подсказката като долен панел,
 * второто — изпълнява действието.
 */
export function live({ text, tip, panel = null, zoom = null }) {
  const tipId = uid('tip');
  const attrs = panel ? ` aria-expanded="false" aria-controls="${panel}"`
    : zoom ? ` data-zoom="${zoom.id}" data-path="${zoom.path.join('.')}"` : '';
  return `<span class="bn-live"><button type="button" class="bn-live-btn num" aria-describedby="${tipId}"${attrs}>${esc(text)}</button><span role="tooltip" id="${tipId}" class="bn-tip">${esc(tip)}</span></span>`;
}

/** Скрит блок, който живо число отваря на място в текста. */
export function livePanel(id, html) {
  return `<div id="${id}" class="bn-panel" hidden>${html}</div>`;
}

/* ── Хоризонтални ленти (прост списък) ───────────────────────────────────── */
/** rows: [{ label, value, show }] — подредени; най-голямата е 100%. */
export function bars(rows, { caption = '' } = {}) {
  const max = Math.max(...rows.map((r) => r.value));
  return `<figure class="bn-bars">${rows.map((r) => `
    <div class="bn-bars-row"><span>${esc(r.label)}</span><strong class="num">${esc(r.show)}</strong>
      <span class="bn-bars-track" aria-hidden="true"><span style="width:${((r.value / max) * 100).toFixed(1)}%"></span></span></div>`).join('')}
    ${caption ? `<figcaption class="bn-src">${caption}</figcaption>` : ''}</figure>`;
}

/* ── Блокове със зум ─────────────────────────────────────────────────────── */
// Дървото на всеки блок се пази тук, за да може кликът да го прерисува.
const ZOOMS = new Map();
const SHADES = ['#0F1B2D', '#2A3A55', '#45556F', '#61708A', '#7D8AA1', '#98A3B6', '#B3BCCB', '#CDD3DD', '#E2E6EC'];

/**
 * tree: { label, rows?: true, gap?: { value, show, note }, kids: [{ label, value, kids? }] }
 * rows: първото ниво се рисува като редове (напр. приходи над разходи), а gap
 * е щрихованата разлика след първия ред. По-навътре — един ред с блокове.
 * show(value) форматира сумите; note — текстът под блока.
 */
export function zoom({ tree, show, rootVal, rootNote, caption = '' }) {
  const id = uid('zoom');
  // Блоковете от стари прерисувания вече ги няма в страницата.
  if (typeof document !== 'undefined') for (const k of ZOOMS.keys()) if (!document.getElementById(k)) ZOOMS.delete(k);
  ZOOMS.set(id, { tree, show, rootVal, rootNote, caption });
  return `<figure class="bn-zoom" id="${id}">${zoomInner(id, [])}</figure>`;
}

function zoomInner(id, path) {
  const { tree, show, rootVal, rootNote, caption } = ZOOMS.get(id);
  const chain = [tree];
  let node = tree;
  for (const i of path) { node = node.kids[i]; chain.push(node); }
  const p = (xs) => xs.join('.');
  const crumbs = chain.map((n, i) => i === chain.length - 1
    ? `<span aria-current="true">${esc(n.label)}</span>`
    : `<button type="button" data-zoom="${id}" data-path="${p(path.slice(0, i))}">${esc(n.label)}</button><span aria-hidden="true">/</span>`).join('');
  const atRoot = path.length === 0;
  const defVal = atRoot && rootVal ? rootVal : show(node.value ?? node.kids.reduce((s, k) => s + k.value, 0));
  const defNote = atRoot && rootNote ? rootNote : `${node.label} · посочете блок`;
  let body;
  if (atRoot && tree.rows) {
    const max = Math.max(...tree.kids.map((k) => k.value));
    body = `<div class="bn-zoom-rows">${tree.kids.map((k, i) => `
      <div class="bn-zoom-row">
        <button type="button" class="bn-zoom-blk" style="flex:${k.value} 1 0;background:${i === 0 ? '#56657E' : '#0F1B2D'}" data-zoom="${id}" data-path="${i}"
          ${rv(show(k.value), `${k.label} · кликнете за разбивка`)} aria-label="${esc(k.label)}, ${esc(show(k.value))}">${esc(k.label)}</button>
        ${i === 0 && tree.gap ? `<span class="bn-zoom-gap" style="flex:${max - k.value} 1 0" tabindex="0" ${rv(tree.gap.show, tree.gap.note)} aria-label="${esc(tree.gap.note)}, ${esc(tree.gap.show)}"></span>` : ''}
      </div>`).join('')}</div>`;
  } else {
    const sum = node.kids.reduce((s, k) => s + k.value, 0);
    body = `<div class="bn-zoom-strip">${node.kids.map((k, i) => {
      const pct = (k.value / sum) * 100;
      const pctS = fmt(pct, 1) + '%';
      const deeper = Boolean(k.kids && k.kids.length);
      return `<button type="button" class="bn-zoom-blk${deeper ? '' : ' is-leaf'}" style="flex:${k.value} 1 0;background:${SHADES[i % SHADES.length]};color:${i < 5 ? '#fff' : '#0F1B2D'}"
        ${deeper ? `data-zoom="${id}" data-path="${p(path.concat(i))}"` : 'aria-disabled="true"'}
        ${rv(show(k.value), `${k.label} · ${pctS} от „${node.label}“${deeper ? ' · кликнете за още' : ''}`)}
        aria-label="${esc(k.label)}, ${esc(show(k.value))}, ${pctS}${deeper ? ', има разбивка' : ''}">
        <span>${pct > 8 ? esc(k.label) : ''}</span><span>${pct > 4 ? fmt(pct, 0) + '%' : ''}</span></button>`;
    }).join('')}</div>`;
  }
  return `<nav class="bn-crumbs" aria-label="Ниво">${crumbs}</nav>
    <div class="bn-scope" data-dv="${esc(defVal)}" data-dn="${esc(defNote)}">${readout(defVal, defNote)}${body}</div>
    ${caption ? `<figcaption class="bn-src">${caption}</figcaption>` : ''}`;
}

function zoomTo(id, pathStr) {
  const el = document.getElementById(id);
  if (!el || !ZOOMS.has(id)) return;
  const path = pathStr === '' ? [] : pathStr.split('.').map(Number);
  el.innerHTML = zoomInner(id, path);
}

/* ── Година по година ────────────────────────────────────────────────────── */
/**
 * points: [{ year, value, plan? }] (null = няма данни); show(v) форматира;
 * ref?: { value, label } — пунктирна черта (напр. таван на ЕС);
 * note?(point) — текст в реда за отчитане; selected — индекс по подразбиране (последна стойност).
 */
export function years({ points, show, ref = null, note = null, height = 180, caption = '' }) {
  const known = points.filter((p) => p.value != null).map((p) => p.value);
  const hi = Math.max(0, ...known, ref ? ref.value : 0);
  const lo = Math.min(0, ...known, ref ? ref.value : 0);
  const span = hi - lo || 1;
  const H = height;
  const Y = (v) => ((hi - v) / span) * H;
  let sel = points.length - 1;
  while (sel > 0 && points[sel].value == null) sel--;
  const noteFor = (p) => {
    const extra = note ? note(p) : '';
    return `${p.year}${p.plan ? ' · план' : ''}${extra ? ' · ' + extra : ''}`;
  };
  const val = (p) => (p.value == null ? 'няма данни' : show(p.value));
  const cols = points.map((p, i) => {
    const v = p.value;
    const top = v == null ? Y(0) - 1 : Math.min(Y(v), Y(0));
    const h = v == null ? 2 : Math.max(2, Math.abs(Y(v) - Y(0)));
    const cls = ['bn-yr-bar', v == null ? 'is-empty' : '', p.plan ? 'is-plan' : '', i === sel ? 'is-sel' : '', v != null && v < 0 ? 'is-neg' : ''].filter(Boolean).join(' ');
    return `<button type="button" class="bn-yr" ${rv(val(p), noteFor(p))} aria-label="${p.year}: ${esc(val(p))}">
      <span class="${cls}" style="top:${top.toFixed(1)}px;height:${h.toFixed(1)}px"></span>
      <span class="bn-yr-label">${"'" + String(p.year).slice(2)}</span></button>`;
  }).join('');
  const zero = lo < 0 ? `<span class="bn-yr-zero" style="top:${Y(0).toFixed(1)}px" aria-hidden="true"></span>` : '';
  const refLine = ref ? `<span class="bn-yr-ref" style="top:${Y(ref.value).toFixed(1)}px" aria-hidden="true"><em>${esc(ref.label)}</em></span>` : '';
  const p = points[sel];
  return `<figure class="bn-years"><div class="bn-scope" data-dv="${esc(val(p))}" data-dn="${esc(noteFor(p))}">
    ${readout(val(p), noteFor(p))}
    <div class="bn-yr-plot" style="height:${H + 22}px"><div class="bn-yr-area" style="height:${H}px">${zero}${refLine}</div><div class="bn-yr-cols">${cols}</div></div>
  </div>${caption ? `<figcaption class="bn-src">${caption}</figcaption>` : ''}</figure>`;
}

/* ── Ред с показател ─────────────────────────────────────────────────────── */
/**
 * m: { label, src, years: [..], values: [..], eu?: [..], show(v), href? }
 * Затворен: име, малка линия, последна стойност (и ЕС). Отворен: цялата редица.
 */
export function metricRow(m) {
  const id = uid('metric');
  const idx = m.values.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
  if (!idx.length) return '';
  const last = idx[idx.length - 1];
  const known = idx.map((i) => m.values[i]);
  const lo = Math.min(...known), hi = Math.max(...known), span = hi - lo || 1;
  const n = m.values.length - 1 || 1;
  const X = (i) => 4 + (i * 152) / n;
  const Yp = (v) => 32 - ((v - lo) / span) * 28;
  const pts = idx.map((i) => `${X(i).toFixed(1)},${Yp(m.values[i]).toFixed(1)}`).join(' ');
  const eu = m.eu && m.eu[last] != null ? ` · ЕС ${m.show(m.eu[last])}` : '';
  const points = m.values.map((v, i) => ({ year: m.years[i], value: v, eu: m.eu ? m.eu[i] : null }));
  return `<div class="bn-metric">
    <button type="button" class="bn-metric-head" aria-expanded="false" aria-controls="${id}">
      <span class="bn-metric-name"><strong>${esc(m.label)}</strong><span class="bn-src">${esc(m.src)}</span></span>
      <svg class="bn-spark" width="160" height="36" viewBox="0 0 160 36" aria-hidden="true"><polyline points="${pts}"/><circle cx="${X(last).toFixed(1)}" cy="${Yp(m.values[last]).toFixed(1)}" r="3"/></svg>
      <span class="bn-metric-last"><strong class="num">${esc(m.show(m.values[last]))}</strong><span>${m.years[last]}${esc(eu)}</span></span>
      <span class="bn-metric-sign" aria-hidden="true"></span>
    </button>
    <div id="${id}" class="bn-metric-body" hidden>
      ${years({ points, show: m.show, height: 140, note: (p) => (p.eu == null ? '' : 'ЕС: ' + m.show(p.eu)) })}
      ${m.href ? `<a class="bn-more" href="${esc(m.href)}">Подробно в раздела →</a>` : ''}
    </div>
  </div>`;
}

/* ── Поведение ───────────────────────────────────────────────────────────── */
const canHover = () => window.matchMedia('(hover: hover)').matches;

function setRead(scope, val, note) {
  const v = scope.querySelector('.bn-read-val');
  const n = scope.querySelector('.bn-read-note');
  if (v) v.textContent = val;
  if (n) n.textContent = note;
}

// Плаваща подсказка: елемент с data-tt (заглавие), data-tv (стойност) и data-tb (обяснение)
// в .bn-scope, която съдържа .bn-float. Показва се точно над посочения елемент.
export const FLOAT = '<div class="bn-float" role="tooltip" hidden><strong class="bn-float-t"></strong><span class="bn-float-v num"></span><span class="bn-float-b"></span></div>';

function showFloat(el) {
  const scope = el.closest('.bn-scope');
  const tip = scope && scope.querySelector('.bn-float');
  if (!tip) return;
  tip.querySelector('.bn-float-t').textContent = el.dataset.tt;
  tip.querySelector('.bn-float-v').textContent = el.dataset.tv || '';
  tip.querySelector('.bn-float-b').textContent = el.dataset.tb || '';
  tip.hidden = false;
  const s = scope.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const half = tip.offsetWidth / 2;
  const mid = r.left + r.width / 2 - s.left;
  const x = Math.min(Math.max(mid, half), s.width - half);
  tip.style.left = `${x}px`;
  tip.style.top = `${r.top - s.top}px`;
  tip.style.setProperty('--arrow', `${mid - x + half}px`);
}

function hideFloats(except) {
  document.querySelectorAll('.bn-float:not([hidden])').forEach((t) => { if (t !== except) t.hidden = true; });
}

function onPoint(e) {
  const tt = e.target.closest('[data-tt]');
  if (tt) showFloat(tt);
  const el = e.target.closest('[data-rv]');
  if (!el) return;
  const scope = el.closest('.bn-scope');
  if (!scope) return;
  setRead(scope, el.dataset.rv, el.dataset.rn);
  scope.querySelectorAll('.bn-yr-bar.is-sel').forEach((b) => b.classList.remove('is-sel'));
  el.querySelector('.bn-yr-bar')?.classList.add('is-sel');
}

function onLeave(e) {
  if (e.target.closest('[data-tt]') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-tt]'))) hideFloats(null);
  const scope = e.target.closest('.bn-scope');
  if (!scope || (e.relatedTarget && scope.contains(e.relatedTarget))) return;
  // Годините запазват последния избор; останалите блокове се връщат по подразбиране.
  if (scope.querySelector('.bn-yr')) return;
  setRead(scope, scope.dataset.dv, scope.dataset.dn);
}

function closeTips(except) {
  document.querySelectorAll('.bn-live.is-tip').forEach((x) => { if (x !== except) x.classList.remove('is-tip'); });
}

function toggle(btn) {
  const target = document.getElementById(btn.getAttribute('aria-controls'));
  if (!target) return;
  const open = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(open));
  target.hidden = !open;
}

function onClick(e) {
  const liveBtn = e.target.closest('.bn-live-btn');
  if (liveBtn) {
    const wrap = liveBtn.parentElement;
    // Телефон: първото докосване показва подсказката като долен панел.
    if (!canHover() && !wrap.classList.contains('is-tip')) {
      closeTips(wrap);
      wrap.classList.add('is-tip');
      return;
    }
    wrap.classList.remove('is-tip');
    if (liveBtn.hasAttribute('aria-controls')) toggle(liveBtn);
    else if (liveBtn.dataset.zoom) {
      zoomTo(liveBtn.dataset.zoom, liveBtn.dataset.path);
      document.getElementById(liveBtn.dataset.zoom)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return;
  }
  closeTips(null);
  if (!e.target.closest('[data-tt]')) hideFloats(null);
  const z = e.target.closest('[data-zoom]');
  if (z) { zoomTo(z.dataset.zoom, z.dataset.path); return; }
  const head = e.target.closest('.bn-metric-head');
  if (head) { toggle(head); return; }
  const yr = e.target.closest('.bn-yr');
  if (yr) onPoint({ target: yr });
}

let ready = false;
/** Закача поведението веднъж за целия документ. */
export function initBn(root = document) {
  if (ready) return;
  ready = true;
  root.addEventListener('mouseover', onPoint);
  root.addEventListener('focusin', onPoint);
  root.addEventListener('mouseout', onLeave);
  root.addEventListener('focusout', onLeave);
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeTips(null); hideFloats(null); } });
}
