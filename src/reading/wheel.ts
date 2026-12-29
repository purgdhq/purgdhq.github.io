import { reducedMotion } from '../engine/css';
import { clamp } from '../engine/math';
import { scrollToNow } from '../scroll/glide';

/** How much of the browser's own distance the page moves. */
const SHARE = 0.85;
/** How soon the page follows. Short, so that it stays right under the hand. */
const FOLLOW_MS = 30;
const LINE_HEIGHT = 16;

/** The page scrolls freely with the wheel and the touchpad, but calmer than by itself. */
export function calmWheel(): void {
  let frame = 0;
  let place = 0;
  let goal = 0;
  let steppedAt = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const step = (now: number) => {
    place += (goal - place) * (1 - Math.exp((steppedAt - now) / FOLLOW_MS));
    steppedAt = now;
    const hasArrived = Math.abs(goal - place) < 0.5;
    scrollToNow(hasArrived ? goal : place);
    if (hasArrived) stop();
    else frame = requestAnimationFrame(step);
  };

  addEventListener(
    'wheel',
    (event) => {
      const isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (event.ctrlKey || reducedMotion.matches || !event.deltaY || isSideways) return;
      event.preventDefault();
      const delta = event.deltaMode ? event.deltaY * LINE_HEIGHT : event.deltaY;
      if (!frame) {
        place = goal = scrollY;
        steppedAt = performance.now();
        frame = requestAnimationFrame(step);
      }
      const last = document.documentElement.scrollHeight - innerHeight;
      goal = clamp(goal + delta * SHARE, 0, last);
    },
    { passive: false },
  );
  // Whatever else moves the page takes over.
  for (const type of ['keydown', 'pointerdown', 'touchstart']) {
    addEventListener(type, stop, { passive: true });
  }
}
