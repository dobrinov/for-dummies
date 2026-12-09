import { defineConfig } from 'vite';
import { ARTICLES } from './src/articles.js';
import { sharePagesPlugin } from './scripts/share-pages.mjs';

// base: './' lets the built site work from any sub-folder (e.g. GitHub Pages).
// sharePagesPlugin: a page with its own og: tags for every guide that lives at #/… (see scripts/share-pages.mjs).
export default defineConfig({
  base: './',
  plugins: [{ ...sharePagesPlugin(ARTICLES), enforce: 'post' }],
});
