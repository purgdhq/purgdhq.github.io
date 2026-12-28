import { scrolling, stopGliding } from './glide';
import { glideLinks } from './links';
import { revealOnScroll } from './reveal';
import { settleSoon } from './settle';
import { followFinger } from './touch';
import { handleWheel } from './wheel';

/** Moves the page one place at a time, at one speed for links, wheel, touchpad and finger. */
export function setUpScrolling(): void {
  let lastScroll = scrollY;
  addEventListener(
    'scroll',
    () => {
      if (!scrolling.isGliding && scrollY !== lastScroll) scrolling.isDown = scrollY > lastScroll;
      lastScroll = scrollY;
      settleSoon();
    },
    { passive: true },
  );
  addEventListener('wheel', handleWheel, { passive: false });
  addEventListener('keydown', () => {
    stopGliding();
    settleSoon();
  });
  followFinger();
  glideLinks();
  revealOnScroll();
}
