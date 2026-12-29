import { reducedMotion } from '../engine/css';
import { screens } from '../engine/screens';
import { glideTo, scrollToNow } from './glide';
import { placeOf } from './places';

/** Links to a place on this page glide there, or jump without animations. The browser can't: covered screens stick to the top of the window. */
export function glideLinks(): void {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    link.addEventListener('click', (event) => {
      const target = document.querySelector<HTMLElement>(link.hash);
      const screen = screens.find(({ element }) => element.contains(target));
      const opensNewTab = event.ctrlKey || event.metaKey || event.shiftKey;
      if (!target || !screen || opensNewTab) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      screen.element.focus({ preventScroll: true });
      const top = placeOf(screen, target);
      if (reducedMotion.matches) scrollToNow(top);
      else glideTo(top);
    });
  }
}
