// Общите файлове за самостоятелните наръчници в public/ и RSS емисията.
//
// guide.css — src/guide.css, същият файл, който приложението внася.
// guide.js  — src/standalone.js: рисува шапката, лентата „← Всички наръчници“, края и долната лента.
// feed.xml  — RSS: по един запис за всеки наръчник и за всяко ново издание.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SITE } from './share-pages.mjs';

const CSS = fileURLToPath(new URL('../src/guide.css', import.meta.url));

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 2026-12-11 → RFC 822, както иска RSS 2.0. */
export function rfc822(iso) {
  const d = new Date(iso + 'T08:00:00Z');
  return `${DAYS[d.getUTCDay()]}, ${String(d.getUTCDate()).padStart(2, '0')} ${MONS[d.getUTCMonth()]} ${d.getUTCFullYear()} 08:00:00 GMT`;
}

/** Пълният адрес на наръчника: входната страница за споделяне, ако има такава. */
export function articleUrl(a) {
  if (a.href.startsWith('#/')) return SITE + (a.share || a.href);
  return SITE + a.href.replace(/^\.\//, '');
}

/** Записите в емисията, най-новите първи: първото издание и всяко следващо. */
export function feedItems(articles) {
  const items = [];
  for (const a of articles) {
    const eds = a.history && a.history.length ? [...a.history].reverse() : [{ date: a.date }];
    eds.forEach((e, i) => {
      const n = i + 1;
      const latest = n === eds.length;
      const title = n === 1 ? `${a.title} for dummies` : `${a.title} for dummies — издание ${n}`;
      const extra = latest && n > 1 && a.whatsNew ? a.whatsNew : n > 1 && e.note ? [e.note] : [];
      const description = [a.dek, ...extra.map((x) => `Ново: ${x}`)].join(' ');
      items.push({ title, link: articleUrl(a), guid: `${a.id}#${n}`, date: e.date, description });
    });
  }
  return items.sort((x, y) => y.date.localeCompare(x.date));
}

export function buildFeed(articles) {
  const items = feedItems(articles);
  const body = items.map((it) => `    <item>
      <title>${xml(it.title)}</title>
      <link>${xml(it.link)}</link>
      <guid isPermaLink="false">${xml(it.guid)}</guid>
      <pubDate>${rfc822(it.date)}</pubDate>
      <description>${xml(it.description)}</description>
    </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>stuff for dummies</title>
    <link>${SITE}</link>
    <atom:link href="${SITE}feed.xml" rel="self" type="application/rss+xml" />
    <description>Сложните неща, обяснени просто: нови наръчници и нови издания.</description>
    <language>bg</language>
    <lastBuildDate>${rfc822(items[0] ? items[0].date : '2026-01-01')}</lastBuildDate>
${body}
  </channel>
</rss>
`;
}

/** Vite: сервира трите файла при разработка и ги записва в dist/ при сглобяване. */
export function guideAssetsPlugin(articles) {
  return {
    name: 'guide-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url && req.url.split(/[?#]/)[0].replace(/^.*\//, '/');
        if (path === '/guide.css') {
          res.setHeader('Content-Type', 'text/css; charset=utf-8');
          return res.end(readFileSync(CSS, 'utf8'));
        }
        if (path === '/feed.xml') {
          res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
          return res.end(buildFeed(articles));
        }
        if (path === '/guide.js') req.url = '/src/standalone.js';
        next();
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'guide.css', source: readFileSync(CSS, 'utf8') });
      this.emitFile({ type: 'asset', fileName: 'feed.xml', source: buildFeed(articles) });
    },
  };
}
