// Наръчникът „Кметовете на София“: вгражда пълния доклад като глави в public/sofia-mayors.html.
//
//   node scripts/build-sofia-mayors.mjs ["reports/Кметовете и СОС на София.md"] [public/sofia-mayors.html] [public/sofia-mayors-report.html]
//
// Страницата се пише на ръка; скриптът подменя само частите между <!-- report:ИМЕ --> и <!-- /report:ИМЕ -->
// (резюмето, разделите на доклада, броя и списъка на източниците). Всеки линк от доклада става бележка [N]
// към един номериран списък „Източници“. Старият адрес sofia-mayors-report.html става пренасочване.
import { readFileSync, writeFileSync } from 'node:fs';

const [src = 'reports/Кметовете и СОС на София.md', pagePath = 'public/sofia-mayors.html', redirectPath = 'public/sofia-mayors-report.html'] = process.argv.slice(2);
const md = readFileSync(src, 'utf8').split('\n');
const SITE = 'https://dobrinov.github.io/for-dummies/';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');

// ---------- източници: всеки адрес получава един номер, по реда на първата поява ----------
const refs = new Map(); // escaped url → { n, labels }
const ref = (label, url) => {
  let r = refs.get(url);
  if (!r) { r = { n: refs.size + 1, labels: [] }; refs.set(url, r); }
  if (!r.labels.includes(label)) r.labels.push(label);
  return `${label}<sup class="g-ref"><a href="#izt-${r.n}">[${r.n}]</a></sup>`;
};
const inline = (s) =>
  esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => ref(label, url))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const badge = (cell) =>
  cell.replace(/(^|[\s/→,(])([ДМСТО])(?=$|[\s/→,)(])/g, (m, p, l) => `${p}<span class="ev ev-${l}">${l}</span>`);
const num = (v) => v.toFixed(1).replace('.', ',');

// ---------- разделите на доклада → главите на наръчника ----------
// [начало на заглавието в доклада, маркер в страницата = id на главата]
const PARTS = [
  ['Как са изградени оценките', 'kak'],
  ['Софиянски', 'sofiyanski'],
  ['Борисов', 'borisov'],
  ['Фандъкова', 'fandakova'],
  ['Терзиев', 'terziev'],
  ['Осем съвета', 'savet'],
  ['Твърди показатели', 'danni'],
  ['Общинските дружества', 'druzhestva'],
  ['Какво не можа да бъде проверено', 'neprovereno'],
  ['Заключение', 'zaklyuchenie'],
  ['Източници', 'iztochnici'],
];
const CHAPTER = { Софиянски: 'sofiyanski', Борисов: 'borisov', Фандъкова: 'fandakova', Терзиев: 'terziev' };

// ---------- data for the custom visuals ----------
const mayors = [
  { name: 'Стефан Софиянски', key: 'Софиянски', term: '1995 – 2005', score: 3.8, sub: [6, 2, 5, 3, 3, 4] },
  { name: 'Бойко Борисов', key: 'Борисов', term: '2005 – 2009', score: 4.8, sub: [7, 3, 6, 4, 4, 5] },
  { name: 'Йорданка Фандъкова', key: 'Фандъкова', term: '2009 – 2023', score: 5.5, sub: [8, 5, 6, 4, 4, 6] },
  { name: 'Васил Терзиев', key: 'Терзиев', term: '2023 – (предварителна)', score: 5.2, sub: [5, 5, 6, 5, 5, 5] },
];
const mayorCrit = ['Инфраструктура', 'Отпадъци, въздух', 'Финанси и дълг', 'Почтеност', 'Градоустройство', 'Основни услуги'];
const councils = [
  ['1995–1999', 4.0, [2, 4, 3, 7]], ['1999–2003', 3.8, [2, 4, 2, 7]], ['2003–2007', 3.0, [3, 3, 3, 3]], ['2007–2011', 5.3, [4, 5, 4, 8]],
  ['2011–2015', 5.8, [4, 6, 5, 8]], ['2015–2019', 5.0, [3, 5, 5, 7]], ['2019–2023', 4.3, [3, 4, 4, 6]], ['2023–2027*', 3.3, [3, 4, 4, 2]],
];
const councilCrit = ['Контрол', 'Ключови решения', 'Почтеност', 'Стабилност'];
// Цветовете на кметовете идват от четирите полета на герба (същите като в интерактивните части на страницата).
const MCOL = { Софиянски: '#D9481F', Борисов: '#F2B705', Фандъкова: '#3E8E3A', Терзиев: '#2F6FB0' };

const C = { right: '#2F7FD1', rad: '#8CC0F0', bsp: '#D62828', gerb: '#12355B', ssd: '#F2A33A', ger: '#8DB634', ndsv: '#E8C400', ataka: '#5B3A29', vmro: '#8B1E3F', ppdb: '#6A4C93', vaz: '#2E7D4F', itn: '#17A2B8', kod: '#7FA8D9', other: '#9A9A9A' };
const seats = [
  ['1995', 'Софиянски', 'medium', [['ОДО (водена от СДС)', 31, C.right], ['Коалиция на БСП', 23, C.bsp], ['„Народен съюз“', 5, C.ger], ['ББ', 1, C.other], ['БКП', 1, C.other]]],
  ['1999', 'Софиянски', 'medium', [['ОДС', 27, C.right], ['БДС „Радикали“', 11, C.rad], ['БСП', 14, C.bsp], ['„Другите за София“', 7, C.ssd], ['БРСП', 1, C.other], ['Независим', 1, C.other]]],
  ['2003', 'Софиянски → Борисов', 'high', [['БСП', 19, C.bsp], ['СДС', 16, C.right], ['ССД (Софиянски)', 15, C.ssd], ['„Гергьовден“–БЗНС-НС–ДП', 7, C.ger], ['НДСВ', 4, C.ndsv]]],
  ['2007', 'Борисов → Фандъкова', 'high', [['ГЕРБ', 33, C.gerb], ['БСП', 12, C.bsp], ['„Обединение за София“ (СДС+ДСБ)', 11, C.right], ['„Атака“', 3, C.ataka], ['НДСВ', 2, C.ndsv]]],
  ['2011', 'Фандъкова', 'high', [['ГЕРБ', 33, C.gerb], ['БСП', 15, C.bsp], ['Синята коалиция', 8, C.right], ['„Атака“', 2, C.ataka], ['НДСВ', 2, C.ndsv], ['ВМРО', 1, C.vmro]]],
  ['2015', 'Фандъкова', 'high', [['ГЕРБ', 30, C.gerb], ['Реформаторски блок', 11, C.right], ['БСП', 7, C.bsp], ['ВМРО', 3, C.vmro], ['„Сердика“', 3, C.other], ['„Глас народен“', 2, C.other], ['„Движение 21“', 2, C.other], ['„Атака“', 2, C.ataka], ['Зелените', 1, C.vaz]]],
  ['2019', 'Фандъкова', 'high', [['ГЕРБ–СДС', 27, C.gerb], ['БСП', 15, C.bsp], ['„Демократична България“', 12, C.right], ['ВМРО', 4, C.vmro], ['„Атака“', 2, C.ataka], ['Борис Бонев (незав.)', 1, C.other]]],
  ['2023', 'Терзиев', 'high', [['ПП–ДБ–„Спаси София“', 23, C.ppdb], ['ГЕРБ–СДС', 14, C.gerb], ['БСП', 9, C.bsp], ['„Възраждане“', 8, C.vaz], ['ИТН', 3, C.itn], ['КОД / „Синя София“', 3, C.kod], ['ВМРО', 1, C.vmro]]],
];
const confLabel = { medium: 'средна достоверност', high: 'висока достоверност' };
for (const [y, , , p] of seats) {
  const sum = p.reduce((a, x) => a + x[1], 0);
  if (sum !== 61) throw new Error(`seats ${y} sum to ${sum}`);
}

const tone = (v) => (v >= 7 ? 'hi' : v >= 5 ? 'mid' : v >= 4 ? 'low' : 'bad');
const bars = (vals, labels) =>
  vals.map((v, i) => `<div class="r-bar"><span class="r-bl">${labels[i]}</span><span class="r-bt"><i class="t-${tone(v)}" style="width:${v * 10}%"></i></span><b>${v}</b></div>`).join('');

const scoreboardHtml = `
<div class="r-cards">${mayors.map((m) => `
  <a class="r-card" href="#${CHAPTER[m.key]}" style="border-top:10px solid ${MCOL[m.key]}">
    <div class="r-ch"><div><h4>${m.name}</h4><p>${m.term}</p></div><div class="r-score t-${tone(m.score)}">${num(m.score)}<small>/10</small></div></div>
    ${bars(m.sub, mayorCrit)}
  </a>`).join('')}
</div>
<h4 class="r-sub">Общински съвети (по мандат)</h4>
<div class="r-cards">${councils.map(([t, s, sub]) => `
  <div class="r-card">
    <div class="r-ch"><div><h4>${t}</h4></div><div class="r-score sm t-${tone(s)}">${num(s)}<small>/10</small></div></div>
    ${bars(sub, councilCrit)}
  </div>`).join('')}
</div>
<p class="r-note">* предварителна оценка — мандатът не е приключил. Оценките са преценка на наръчника по описаните по-горе критерии, а не официална мярка. Таблиците по-долу повтарят същите числа.</p>`;

const seatsHtml = `
<div class="r-seats">${seats.map(([y, mayor, conf, parties]) => `
  <div class="r-srow">
    <div class="r-sy"><b>${y}</b><span>${mayor}</span><span class="r-conf r-conf-${conf}">${confLabel[conf]}</span></div>
    <div>
      <div class="r-sbar" role="img" aria-label="${y}: ${esc(parties.map((p) => `${p[0]} ${p[1]}`).join(', '))}">
        ${parties.map(([n, k, c]) => `<span style="flex:${k};background:${c}" title="${esc(n)}: ${k} мандата">${k >= 3 ? k : ''}</span>`).join('')}
        <em class="r-maj" title="Граница на мнозинството: 31 от 61"></em>
      </div>
      <div class="r-sleg">${parties.map(([n, k, c]) => `<span><i style="background:${c}"></i>${esc(n)} <b>${k}</b></span>`).join('')}</div>
    </div>
  </div>`).join('')}
  <p class="r-note">Всяка лента показва 61-те мандата според изборния резултат; пунктирът отбелязва мнозинството от 31. Цветовете групират сродни партии (синьо: десницата, произлязла от СДС; тъмносиньо: ГЕРБ; червено: БСП).</p>
</div>`;

// ---------- markdown → html, по раздели ----------
let title = '';
let lede = '';
const parts = []; // { title, id, html }
const usedIds = new Set(PARTS.map(([, key]) => key).concat(['nakratko', 'kmetove', 'pishtov', 'sadarzhanie']));
const uid = (base) => {
  let id = base;
  for (let k = 2; usedIds.has(id); k++) id = `${base}-${k}`;
  usedIds.add(id);
  return id;
};
let cur = null;
let lastH3 = '';
let pendingVisual = null;
let i = 0;
const isTable = (l) => l.startsWith('|');
const cells = (l) => l.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
const add = (h) => {
  if (!cur) throw new Error('content before the first section heading (after the summary)');
  cur.html += h;
};

while (i < md.length) {
  const l = md[i];
  if (!l.trim()) { i++; continue; }
  if (l.startsWith('# ')) { title = l.slice(2).trim(); i++; continue; }
  if (l.startsWith('## ')) {
    const t = l.slice(3).trim();
    // id-тата от стария адрес sofia-mayors-report.html#… остават, за да работят старите линкове.
    cur = { title: t, id: uid(slug(t)), html: '' };
    parts.push(cur);
    lastH3 = '';
    i++; continue;
  }
  if (l.startsWith('### ')) {
    const t = l.slice(4).trim();
    lastH3 = t;
    const cls = /^Какво се получи/.test(t) ? ' r-good' : /^Какво не се получи/.test(t) ? ' r-bad' : '';
    add(`<h3 class="r-h3${cls}" id="${uid(slug(t))}">${inline(t)}</h3>`);
    if (t === 'Класиране') add(scoreboardHtml);
    if (t.startsWith('Разпределение на мандатите')) pendingVisual = seatsHtml;
    i++; continue;
  }
  if (isTable(l)) {
    const rows = [];
    while (i < md.length && isTable(md[i])) { rows.push(cells(md[i])); i++; }
    const head = rows[0];
    const body = rows.slice(2);
    const evCol = head.findIndex((h) => h === 'Доказателство');
    let kind = '';
    if (head[0] === 'Добро' || /^Какво се получи/.test(lastH3)) kind = ' r-good';
    if (head[0] === 'Лошо' || /^Какво не се получи/.test(lastH3)) kind = ' r-bad';
    if (pendingVisual) { add(pendingVisual); pendingVisual = null; }
    let h = `<div class="r-tw${kind}"><table><thead><tr>${head.map((x) => `<th>${inline(x)}</th>`).join('')}</tr></thead><tbody>`;
    for (const r of body) {
      h += '<tr>' + head.map((_, c) => {
        let v = inline(r[c] ?? '');
        if (c === evCol) v = badge(v);
        return `<td${c === evCol ? ' class="r-evc"' : ''}>${v}</td>`;
      }).join('') + '</tr>';
    }
    add(h + '</tbody></table></div>');
    continue;
  }
  if (l.startsWith('- ')) {
    let h = '<ul class="r-list">';
    while (i < md.length && md[i].startsWith('- ')) { h += `<li>${inline(md[i].slice(2))}</li>`; i++; }
    add(h + '</ul>');
    continue;
  }
  if (!lede) { lede = inline(l); i++; continue; }
  add(`<p class="d-body">${inline(l)}</p>`);
  i++;
}

if (parts.length !== PARTS.length) throw new Error(`the report has ${parts.length} sections, the guide expects ${PARTS.length}`);
parts.forEach((p, k) => {
  if (!p.title.startsWith(PARTS[k][0])) throw new Error(`section ${k + 1} „${p.title}“ should start with „${PARTS[k][0]}“`);
});
const all = parts.map((p) => p.html).join('') + lede;
if (/\]\(/.test(all)) throw new Error('unconverted markdown link left in output');
const badgeCount = (all.match(/class="ev ev-/g) || []).length;
if (badgeCount < 100) throw new Error(`only ${badgeCount} evidence badges — check the Доказателство column and labels`);

// Резюмето: първото изречение отделно, останалото след него.
const cut = lede.search(/\.\s(?=[А-ЯA-Z])/);
if (cut < 40) throw new Error('could not split the summary after its first sentence');
const ledeHtml = `
<div class="d-box is-remember"><div class="d-box-icon"><span class="g-dot">!</span>НАКРАТКО</div><div class="d-box-text"><strong>${esc(title)}</strong><p>${lede.slice(0, cut + 1)}</p><p>${lede.slice(cut + 2)}</p></div></div>
`;

// ---------- главите ----------
const regions = { lede: ledeHtml };
parts.forEach((p, k) => {
  const key = PARTS[k][1];
  if (key === 'iztochnici') return;
  regions[key] = `\n<div class="r-part" id="${p.id}">\n<p class="r-thesis">${inline(p.title)}</p>\n${p.html}\n</div>\n`;
});

// Източниците на интерактивните части (данните в <script> на страницата, извън маркерите) влизат в същия
// номериран списък след тези от текста: {"src": "…", "srcLabel": "…"} и ['…', 'https://…', 'Етикет'].
let page = readFileSync(pagePath, 'utf8');
const handWritten = page.replace(/<!-- report:(\w+) -->[\s\S]*?<!-- \/report:\1 -->/g, '');
for (const m of handWritten.matchAll(/"src":\s*"(https?:\/\/[^"]+)"(?:,\s*"srcLabel":\s*"([^"]+)")?/g)) ref(esc(m[2] || 'източник'), esc(m[1]));
for (const m of handWritten.matchAll(/'(https?:\/\/[^']+)',\s*'([^']+)'/g)) ref(esc(m[2]), esc(m[1]));

// „Източници“: обяснение, групите от доклада и един номериран списък с всички адреси.
const srcPart = parts[parts.length - 1];
const host = (u) => { try { return new URL(unesc(u)).hostname.replace(/^www\./, ''); } catch { return ''; } };
const list = [...refs].map(([url, r]) =>
  `<li id="izt-${r.n}"><a href="${url}" title="${url}" target="_blank" rel="noopener">${r.labels.slice(0, 3).join(' · ')}</a> <span class="s-host">${host(url)}</span></li>`).join('\n');
regions.iztochnici = `
<div class="r-part" id="${srcPart.id}">
<p>Съставено от публични документи: доклади на Сметната палата, отчети за бюджета и дълга на Столична община, документи на СОС, Евростат, съдебни решения и медийни публикации. Бележките [N] в текста и в интерактивните части водят до номерирания списък по-долу.</p>
<p>Етикети за доказателствата: <span class="ev ev-Д">Д</span> документирано · <span class="ev ev-М">М</span> медийна информация · <span class="ev ev-С">С</span> самоотчет на общината · <span class="ev ev-Т">Т</span> твърдение или обвинение · <span class="ev ev-О">О</span> само откъс от търсачка.</p>
<h3 class="r-h3">Основните източници по групи</h3>
${srcPart.html.replace(/<p class="d-body">/g, '<p>')}
<h3 class="r-h3">Всички източници (${refs.size})</h3>
</div>
<ol class="s-sources">
${list}
</ol>
<p>„for dummies“ е независим граждански проект. Гербът на София е използван като символ на града и не означава одобрение от Столична община.</p>
`;
regions.count = String(refs.size);

for (const [name, html] of Object.entries(regions)) {
  const re = new RegExp(`(<!-- report:${name} -->)[\\s\\S]*?(<!-- /report:${name} -->)`);
  if (!re.test(page)) throw new Error(`${pagePath} has no <!-- report:${name} --> … <!-- /report:${name} --> markers`);
  page = page.replace(re, (m, a, b) => a + html + b);
}
if (/sofia-mayors-report\.html/.test(page)) throw new Error(`${pagePath} still links to sofia-mayors-report.html`);
writeFileSync(pagePath, page);

// ---------- старият адрес: пренасочване към главите (запазва #котвата, ако има) ----------
const FIRST = 'nakratko';
const target = `./sofia-mayors.html#${FIRST}`;
const redirect = `<!doctype html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Кметовете на София for dummies</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE}sofia-mayors.html">
<meta property="og:type" content="article">
<meta property="og:locale" content="bg_BG">
<meta property="og:site_name" content="for dummies">
<meta property="og:title" content="Кметовете на София for dummies">
<meta property="og:description" content="Кой как управлява София, 1995–2026: четирима кмета и осем общински съвета, оценени по документи и данни.">
<meta property="og:url" content="${SITE}sofia-mayors.html">
<meta property="og:image" content="${SITE}og-sofia.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Кметовете на София for dummies: 4 кмета, 8 общински съвета, 30 години, с герба на София">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}og-sofia.png">
<meta http-equiv="refresh" content="2; url=${target}">
<!-- Privacy-friendly analytics by Plausible: старият адрес се брои, после пренасочва (ref= показва откъде са дошли). -->
<script async src="https://stats.aparatnata.com/js/pa-Il5YZKAVtvjfIissqaYtJ.js"></script>
<script>
  window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init()
</script>
<script>
  (function () {
    var done = false;
    function go() {
      if (done) return;
      done = true;
      location.replace('./sofia-mayors.html?ref=sofia-mayors-report' + (location.hash.length > 1 ? location.hash : '#${FIRST}'));
    }
    window.addEventListener('load', function () { setTimeout(go, 150); });
    setTimeout(go, 1500);
  })();
</script>
</head>
<body>
<p>Пълният доклад вече е част от наръчника. <a href="${target}">Към „Кметовете на София for dummies“</a>.</p>
</body>
</html>
`;
writeFileSync(redirectPath, redirect);
console.log('ok:', parts.length, 'sections;', (all.match(/<table>/g) || []).length, 'tables;', refs.size, 'sources;', badgeCount, 'evidence badges');
