import { reducedMotion } from '../engine/css';
import { easeInOut, progress } from '../engine/math';

/** A little longer than the lists take to open and close in `reading.css`. */
const FOLD_MS = 600;

/** Holds what somebody clicked where it is, while something above it opens or closes. If it is below `lowest`, it glides up to there. */
export function keepInPlace(line: HTMLElement, lowest = Infinity): void {
  const { top } = line.getBoundingClientRect();
  const up = Math.max(0, top - lowest);
  const startedAt = performance.now();
  const duration = reducedMotion.matches ? 1 : FOLD_MS;
  const scrolling = new AbortController();
  for (const type of ['wheel', 'touchmove', 'keydown']) {
    addEventListener(type, () => scrolling.abort(), { signal: scrolling.signal, passive: true });
  }
  const hold = (now: number) => {
    if (scrolling.signal.aborted) return;
    const share = progress(now, startedAt, duration);
    const goal = top - up * easeInOut(share);
    scrollBy({ top: line.getBoundingClientRect().top - goal, behavior: 'instant' });
    if (share < 1) requestAnimationFrame(hold);
    else scrolling.abort();
  };
  requestAnimationFrame(hold);
}
