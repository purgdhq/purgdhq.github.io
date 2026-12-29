import { showFocus } from './focus';
import { scrolling } from './glide';
import { handleKey } from './keys';
import { glideLinks } from './links';
import { revealOnScroll } from './reveal';
import { keepPlace } from './resting';
import { settleSoon } from './settle';
import { followFinger } from './touch';
import { handleWheel } from './wheel';

/** Moves the page one place at a time, at one speed for links, keys, wheel, touchpad and finger. */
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
  addEventListener('keydown', handleKey);
  addEventListener('focusin', showFocus);
  addEventListener('resize', keepPlace);
  followFinger();
  glideLinks();
  revealOnScroll();
}
