// Входни страници за споделяне на наръчниците в сайта (#/…).
//
// Социалните мрежи не четат нищо след „#“, затова за всеки такъв наръчник при сглобяване се прави
// копие на index.html (напр. taxes-2027-for-dummies.html) със собствени og: и twitter: тагове.
// Копието пуска същото приложение и само отваря адреса на наръчника, ако няма друг.

export const SITE = 'https://dobrinov.github.io/stuff-for-dummies/';

/** Наръчниците, за които се прави входна страница: { file, route, title, description, image, alt }. */
export function sharePages(articles) {
  return articles
    .filter((a) => a.share && a.href.startsWith('#/'))
    .map((a) => ({
      file: a.share,
      route: a.href.slice(2),
      title: `${a.title} for dummies`,
      description: a.og.description,
      image: a.og.image,
      alt: a.og.alt,
    }));
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function setMeta(html, attr, name, value) {
  const re = new RegExp(`(<meta ${attr}="${name}" content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`index.html няма <meta ${attr}="${name}">`);
  return html.replace(re, `$1${esc(value)}$2`);
}

/** index.html → входна страница с таговете на наръчника. */
export function withMeta(html, p) {
  const url = SITE + p.file;
  const image = SITE + p.image;
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(p.title)} — stuff for dummies</title>`);
  out = setMeta(out, 'name', 'description', p.description);
  out = setMeta(out, 'property', 'og:type', 'article');
  out = setMeta(out, 'property', 'og:title', p.title);
  out = setMeta(out, 'property', 'og:description', p.description);
  out = setMeta(out, 'property', 'og:url', url);
  out = setMeta(out, 'property', 'og:image', image);
  out = setMeta(out, 'property', 'og:image:alt', p.alt);
  out = setMeta(out, 'name', 'twitter:title', p.title);
  out = setMeta(out, 'name', 'twitter:description', p.description);
  out = setMeta(out, 'name', 'twitter:image', image);
  out = setMeta(out, 'name', 'twitter:image:alt', p.alt);
  // Отваря наръчника, преди приложението да прочете адреса.
  const boot = `<link rel="canonical" href="${url}" />\n  <script>if (!location.hash || location.hash === '#/') history.replaceState(null, '', '#/${p.route}');</script>\n</head>`;
  return out.replace('</head>', boot);
}

/** Vite: прави входните страници при сглобяване и ги сервира при разработка. */
export function sharePagesPlugin(articles) {
  const pages = sharePages(articles);
  return {
    name: 'share-pages',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const file = req.url && req.url.split(/[?#]/)[0].split('/').pop();
        if (pages.some((p) => p.file === file)) req.url = '/index.html';
        next();
      });
    },
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (!index) return;
      for (const p of pages) {
        this.emitFile({ type: 'asset', fileName: p.file, source: withMeta(String(index.source), p) });
      }
    },
  };
}
