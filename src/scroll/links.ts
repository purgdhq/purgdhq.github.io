import { reducedMotion } from '../engine/css';
import { glideTo } from './glide';

/** Links to a place on this page glide there. Without animations the browser jumps there by itself. */
export function glideLinks(): void {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    link.addEventListener('click', (event) => {
      const target = document.querySelector<HTMLElement>(link.hash);
      const opensNewTab = event.ctrlKey || event.metaKey || event.shiftKey;
      if (!target || opensNewTab || reducedMotion.matches) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      target.closest<HTMLElement>('.screen')!.focus({ preventScroll: true });
      glideTo(scrollY + target.getBoundingClientRect().top);
    });
  }
}
