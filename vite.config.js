import { defineConfig } from 'vite';
import { ARTICLES } from './src/articles.js';
import { sharePagesPlugin } from './scripts/share-pages.mjs';
import { guideAssetsPlugin } from './scripts/guide-assets.mjs';

// base: './' lets the built site work from any sub-folder (e.g. GitHub Pages).
// sharePagesPlugin: a page with its own og: tags for every guide that lives at #/… (see scripts/share-pages.mjs).
// guideAssetsPlugin: guide.css, guide.js and feed.xml for the standalone guides in public/ (see scripts/guide-assets.mjs).
export default defineConfig({
  base: './',
  plugins: [{ ...sharePagesPlugin(ARTICLES), enforce: 'post' }, guideAssetsPlugin(ARTICLES)],
  build: {
    rollupOptions: {
      input: { main: 'index.html', guide: 'src/standalone.js' },
      output: {
        // guide.js has a fixed name: the pages in public/ link it as ./guide.js.
        entryFileNames: (chunk) => (chunk.name === 'guide' ? 'guide.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
});
