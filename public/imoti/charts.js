// Графиките на „Имоти for dummies“: линии с вертикален курсор и подсказка, хоризонтални ленти, стълбове.
// Рисуват SVG от данните; цветовете на сериите са проверени за цветна слепота (teal, оранжево, лилаво).
export const SERIES = ['#0089A0', '#D9480F', '#6D28D9'];
const INK = '#111111';
const GRID = '#E8E4CC';
const MUTED = '#4A4A40';

const nf = new Map();
export function num(v, d = 0) {
  if (v == null || !Number.isFinite(v)) return '—';
  if (!nf.has(d)) nf.set(d, new Intl.NumberFormat('bg-BG', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }));
  return nf.get(d).format(v).replace(/ | /g, ' ');
}
export const eur = (v, d = 0) => (v < 0 ? '−€' : '€') + num(Math.abs(v), d);
export const pct = (v, d = 1) => num(v * 100, d) + '%';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Етикет на оста x: всеки every-ти и последният, без да се застъпват. */
/** На телефон графиките са по-тесни, за да са надписите четими. */
const narrow = () => typeof window !== 'undefined' && window.innerWidth < 640;

const tickOn = (i, n, every) => i === n - 1 || (i % every === 0 && n - 1 - i >= every);

function scale(lo, hi, n = 5) {
  if (hi === lo) hi = lo + 1;
  const span = hi - lo;
  const mag = Math.pow(10, Math.floor(Math.log10(span / n)));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => span / s <= n) || 10 * mag;
  const a = Math.floor(lo / step) * step;
  const b = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = a; v <= b + step / 2; v += step) ticks.push(Math.round(v / step) * step);
  return { lo: a, hi: b, ticks };
}

/**
 * Линейна графика.
 * o: { x: [етикети], series: [{ name, values, color?, dash? }], fmt(v), yFmt(v), title, zero (от нула), band: { from, to, label } , mark: { i, label } }
 */
export function line(o) {
  const nw = narrow();
  const W = nw ? 420 : 760, H = nw ? 300 : 320, L = nw ? 58 : 64, R = 18, T = 18, B = nw ? 262 : 280;
  const all = o.series.flatMap((s) => s.values).filter((v) => v != null);
  let lo = Math.min(...all), hi = Math.max(...all);
  if (o.zero !== false) lo = Math.min(0, lo);
  const sc = scale(lo, hi);
  const n = o.x.length;
  const X = (i) => L + (i * (W - L - R)) / Math.max(1, n - 1);
  const Y = (v) => B - ((v - sc.lo) / (sc.hi - sc.lo)) * (B - T);
  const yf = o.yFmt || o.fmt || ((v) => num(v));
  const every = Math.ceil(n / (nw ? 5 : 9));
  const grid = sc.ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${v === 0 ? '#9A9A8A' : GRID}"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="ch-tick">${esc(yf(v))}</text>`).join('');
  const xs = o.x.map((x, i) => tickOn(i, n, every)
    ? `<text x="${X(i).toFixed(1)}" y="${B + 24}" text-anchor="middle" class="ch-tick">${esc(x)}</text>` : '').join('');
  const band = o.band ? `<rect x="${X(o.band.from)}" y="${T}" width="${X(o.band.to) - X(o.band.from)}" height="${B - T}" fill="#FFF6B8"/><text x="${X(o.band.from) + 6}" y="${T + 16}" class="ch-tick">${esc(o.band.label)}</text>` : '';
  const paths = o.series.map((s, k) => {
    const c = s.color || SERIES[k];
    let d = '';
    s.values.forEach((v, i) => { if (v != null) d += (d && s.values[i - 1] != null ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
    const lastI = s.values.map((v, i) => (v != null ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
    const end = lastI >= 0 ? `<circle cx="${X(lastI).toFixed(1)}" cy="${Y(s.values[lastI]).toFixed(1)}" r="4.5" fill="${c}" stroke="#fff" stroke-width="2"/>` : '';
    return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="6 5"' : ''}/>${end}`;
  }).join('');
  const legend = o.series.length > 1 ? `<div class="ch-legend">${o.series.map((s, k) => `<span><i style="background:${s.color || SERIES[k]}${s.dash ? ';height:0;border-top:3px dashed ' + (s.color || SERIES[k]) + ';background:none' : ''}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
  const data = esc(JSON.stringify({ x: o.x, s: o.series.map((s, k) => ({ n: s.name, v: s.values, c: s.color || SERIES[k] })) }));
  return `${legend}<div class="ch-wrap" data-line="${data}" data-l="${L}" data-r="${R}" data-w="${W}" data-fmt="${esc(o.fmtKey || '')}">
    <svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || '')}">${band}${grid}${paths}${xs}<line class="ch-cursor" x1="0" x2="0" y1="${T}" y2="${B}" stroke="${INK}" stroke-dasharray="3 4" visibility="hidden"/></svg>
    <div class="ch-tip" hidden></div></div>`;
}

/** Хоризонтални ленти: [{ label, value, note?, hl? }]. */
export function hbars(rows, fmt = (v) => num(v), opts = {}) {
  const max = opts.max || Math.max(...rows.map((r) => r.value));
  return `<div class="ch-hbars">${rows.map((r) => `
    <div class="ch-hbar${r.hl ? ' is-hl' : ''}" tabindex="0"${r.note ? ` title="${esc(r.note)}"` : ''}>
      <span class="ch-hbar-l">${esc(r.label)}</span>
      <span class="ch-hbar-t"><i style="width:${Math.max(0.5, (r.value / max) * 100).toFixed(2)}%"></i></span>
      <b class="num">${esc(fmt(r.value))}</b>
      ${r.note ? `<small>${esc(r.note)}</small>` : ''}
    </div>`).join('')}</div>`;
}

/** Стълбове по години: { x, values, fmt, hl (индекс), title, color }. */
export function cols(o) {
  const nw = narrow();
  const W = nw ? 420 : 760, H = nw ? 290 : 300, L = nw ? 70 : 64, R = 10, T = 14, B = nw ? 256 : 262;
  const vals = o.values.filter((v) => v != null);
  const sc = scale(Math.min(0, ...vals), Math.max(...vals));
  const n = o.x.length;
  const bw = (W - L - R) / n;
  const Y = (v) => B - ((v - sc.lo) / (sc.hi - sc.lo)) * (B - T);
  const f = o.fmt || ((v) => num(v));
  const yf = o.yFmt || f;
  const every = Math.ceil(n / (nw ? 5 : 10));
  const grid = sc.ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${GRID}"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="ch-tick">${esc(yf(v))}</text>`).join('');
  const bars = o.values.map((v, i) => {
    const x = L + i * bw + 1;
    const lab = tickOn(i, n, every) ? `<text x="${(x + bw / 2 - 1).toFixed(1)}" y="${B + 22}" text-anchor="middle" class="ch-tick">${esc(o.x[i])}</text>` : '';
    if (v == null) return lab;
    const y0 = Y(Math.max(0, v)), h = Math.abs(Y(v) - Y(0));
    const c = (o.colorAt && o.colorAt(i)) || (o.hl === i ? '#D9480F' : o.color || INK);
    return `<g class="ch-col" tabindex="0" data-tip="${esc(o.x[i] + ': ' + f(v) + (o.notes && o.notes[i] ? ' · ' + o.notes[i] : ''))}">
      <rect x="${x.toFixed(1)}" y="${T}" width="${(bw - 2).toFixed(1)}" height="${B - T}" fill="transparent"/>
      <rect x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${Math.max(1, h).toFixed(1)}" rx="3" fill="${c}"/></g>${lab}`;
  }).join('');
  return `<div class="ch-wrap"><svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || '')}">${grid}${bars}</svg><div class="ch-tip" hidden></div></div>`;
}

/** Подсказки: курсор по линиите и по стълбовете. fmts: { ключ: функция } за data-fmt. */
export function wire(root, fmts = {}) {
  root.querySelectorAll('.ch-wrap[data-line]').forEach((w) => {
    if (w._wired) return;
    w._wired = true;
    const d = JSON.parse(w.dataset.line);
    const svg = w.querySelector('svg');
    const cur = w.querySelector('.ch-cursor');
    const tip = w.querySelector('.ch-tip');
    const L = +w.dataset.l, R = +w.dataset.r, W = +w.dataset.w;
    const f = fmts[w.dataset.fmt] || ((v) => num(v, 1));
    const n = d.x.length;
    const show = (clientX) => {
      const box = svg.getBoundingClientRect();
      const sx = ((clientX - box.left) / box.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(((sx - L) / (W - L - R)) * (n - 1))));
      const x = L + (i * (W - L - R)) / Math.max(1, n - 1);
      cur.setAttribute('x1', x); cur.setAttribute('x2', x); cur.setAttribute('visibility', 'visible');
      tip.innerHTML = `<b>${esc(d.x[i])}</b>` + d.s.map((s) => `<span><i style="background:${s.c}"></i>${esc(s.n)}: <strong>${esc(s.v[i] == null ? 'няма данни' : f(s.v[i]))}</strong></span>`).join('');
      tip.hidden = false;
      const px = (x / W) * box.width;
      tip.style.left = Math.min(box.width - tip.offsetWidth, Math.max(0, px - tip.offsetWidth / 2)) + 'px';
    };
    const hide = () => { tip.hidden = true; cur.setAttribute('visibility', 'hidden'); };
    svg.addEventListener('pointermove', (e) => show(e.clientX));
    svg.addEventListener('pointerdown', (e) => show(e.clientX));
    svg.addEventListener('pointerleave', hide);
  });
  root.querySelectorAll('.ch-wrap:not([data-line])').forEach((w) => {
    if (w._wired) return;
    w._wired = true;
    const tip = w.querySelector('.ch-tip');
    if (!tip) return;
    const on = (g) => {
      tip.textContent = g.dataset.tip;
      tip.hidden = false;
      const box = w.getBoundingClientRect();
      const r = g.getBoundingClientRect();
      tip.style.left = Math.min(box.width - tip.offsetWidth, Math.max(0, r.left - box.left + r.width / 2 - tip.offsetWidth / 2)) + 'px';
    };
    w.querySelectorAll('.ch-col').forEach((g) => {
      g.addEventListener('pointerenter', () => on(g));
      g.addEventListener('focus', () => on(g));
      g.addEventListener('pointerleave', () => { tip.hidden = true; });
      g.addEventListener('blur', () => { tip.hidden = true; });
    });
  });
}
