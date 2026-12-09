import { ARTICLES } from '../articles.js';

// Наръчниците в сайта имат своя входна страница с og: тагове (scripts/share-pages.mjs).
// Адресът винаги е тази страница, за да се споделя с правилното заглавие и картинка.
export const SHARE_FILES = Object.fromEntries(ARTICLES.filter((a) => a.share && a.href.startsWith('#/')).map((a) => [a.href.slice(2), a.share]));
const SHARE_SET = new Set(Object.values(SHARE_FILES));

/** Адресът, на който трябва да е страницата, или null, ако вече е там. */
export function shareUrl(pathname, hash, route) {
  const dir = pathname.replace(/[^/]*$/, '');
  const file = pathname.slice(dir.length);
  const want = SHARE_FILES[route] || '';
  const onIndex = file === '' || file === 'index.html';
  if (want ? file === want : onIndex || !SHARE_SET.has(file)) return null;
  return dir + want + hash;
}
