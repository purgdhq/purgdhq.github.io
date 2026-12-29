import { clamp } from '../engine/math';
import { goTo, stopGliding } from '../scroll/glide';

/** Links to a place on this page glide there, as fast as on the front page. */
export function glideLinks(links: HTMLAnchorElement[]): void {
  for (const link of links) {
    link.addEventListener('click', (event) => {
      const opensNewTab = event.ctrlKey || event.metaKey || event.shiftKey;
      if (event.defaultPrevented || opensNewTab) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      goTo(topOf(document.querySelector(link.hash)!));
    });
  }
  // Whoever scrolls takes over.
  for (const type of ['wheel', 'touchstart', 'keydown']) {
    addEventListener(type, stopGliding, { passive: true });
  }
}

function topOf(target: Element): number {
  const room = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  const last = document.documentElement.scrollHeight - innerHeight;
  const top = target.getBoundingClientRect().top + scrollY - room;
  return clamp(top, 0, last);
}
