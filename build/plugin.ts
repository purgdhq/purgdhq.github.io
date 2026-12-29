import type { Plugin } from 'vite';
import { FOOTER, header } from './frame.ts';
import { versions } from './versions.ts';

/** A new page slides over the old one, like one screen over the other. Browsers decide on it before the style sheets have arrived. */
const SLIDE = `
  @media (prefers-reduced-motion: no-preference) {
    @view-transition { navigation: auto }
  }
  ::view-transition-old(root), ::view-transition-new(root) {
    animation: 0.7s cubic-bezier(0.6, 0, 0.1, 1) both;
    mix-blend-mode: normal;
  }
  ::view-transition-old(root) { animation-name: page-out }
  ::view-transition-new(root) { animation-name: page-in }
  .top { view-transition-name: bar }
  .nav-links:has(.nav-here) > [href='/docs/'] { view-transition-name: bar-docs }
  .nav-links:has(.nav-here) > [href='/whats-new/'] { view-transition-name: bar-whats-new }
  .nav-here { view-transition-name: bar-here }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) {
    animation-duration: 0.7s;
    animation-timing-function: cubic-bezier(0.6, 0, 0.1, 1);
  }
  ::view-transition-group(bar-here) { z-index: 1 }
  ::view-transition-group(bar-docs), ::view-transition-group(bar-whats-new) { z-index: 2 }
  @keyframes page-out { to { transform: translateY(-45%) } }
  @keyframes page-in { from { transform: translateY(100%) } }`;

/** Gets a page of this site as soon as the pointer rests on its link. */
const PREFETCH = JSON.stringify({
  prefetch: [{ where: { href_matches: '/*' }, eagerness: 'moderate' }],
});

/** Writes what the pages share, and the versions, into their HTML. */
export const sharedParts = (): Plugin => ({
  name: 'shared-parts',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { path }) => ({
      html: html
        .replace('<!-- header -->', () => header(path))
        .replace('<!-- footer -->', () => FOOTER)
        .replace('<!-- versions -->', () => versions()),
      tags: [
        { tag: 'style', children: SLIDE },
        { tag: 'script', attrs: { type: 'speculationrules' }, children: PREFETCH },
      ],
    }),
  },
});

/** A page is first shown once its script ran, so that it never slides in at the wrong place. Vite writes the script tags itself, so this comes after. */
export const startBeforeShowing = (): Plugin => ({
  name: 'start-before-showing',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html.replaceAll('<script type="module"', '<script blocking="render" type="module"'),
  },
});
