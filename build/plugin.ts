import type { Plugin } from 'vite';
import { footer, header } from './frame.ts';
import { versions } from './versions.ts';

/** A soft fade from page to page. Browsers decide on it before the style sheets have arrived. */
const FADE =
  '@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto } }';

/** Writes what the pages to read share, and the versions, into their HTML. */
export const readingPages = (): Plugin => ({
  name: 'reading-pages',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { path }) => ({
      html: html
        .replace('<!-- header -->', () => header(path))
        .replace('<!-- footer -->', () => footer)
        .replace('<!-- versions -->', () => versions()),
      tags: [{ tag: 'style', children: FADE }],
    }),
  },
});
