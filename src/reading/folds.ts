import { reducedMotion } from '../engine/css';

/** A little longer than the lists take to open and close in `reading.css`. */
const FOLD_MS = 600;

/** Holds the line that somebody clicked where it is, while an open list above it closes. */
export function keepInPlace(summary: HTMLElement): void {
  summary.addEventListener('click', () => {
    const { top } = summary.getBoundingClientRect();
    const until = performance.now() + (reducedMotion.matches ? 0 : FOLD_MS);
    const scrolling = new AbortController();
    for (const type of ['wheel', 'touchmove', 'keydown']) {
      addEventListener(type, () => scrolling.abort(), { signal: scrolling.signal, passive: true });
    }
    const hold = (now: number) => {
      if (scrolling.signal.aborted) return;
      const moved = summary.getBoundingClientRect().top - top;
      scrollBy({ top: moved, behavior: 'instant' });
      if (now < until) requestAnimationFrame(hold);
      else scrolling.abort();
    };
    requestAnimationFrame(hold);
  });
}
