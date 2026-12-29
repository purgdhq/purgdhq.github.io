import { reducedMotion } from '../engine/css';
import { clamp, easeInOut, progress } from '../engine/math';
import { scrollToNow } from '../scroll/glide';

/** A little longer than the lists take to open and close in `reading.css`. */
const FOLD_MS = 600;

const screens = document.querySelectorAll<HTMLElement>('.screen');

let letGo = () => {};

/**
 * Holds what somebody clicked where it is, while something above it opens or closes. If it is below `lowest`, it glides up to there.
 * The page itself is moved and scrolled only once at the end: phones scroll and lay out separately, so scrolling with every frame would shake.
 */
export function keepInPlace(line: HTMLElement, lowest = Infinity): void {
  letGo();
  const { top } = line.getBoundingClientRect();
  const up = Math.max(0, top - lowest);
  const startedAt = performance.now();
  const duration = reducedMotion.matches ? 1 : FOLD_MS;
  /** How far the page is moved up. */
  let shift = 0;
  let frame = 0;

  const move = (to: number) => {
    shift = to;
    for (const screen of screens) screen.style.transform = to ? `translateY(${-to}px)` : '';
  };
  const hold = (now: number) => {
    const share = progress(now, startedAt, duration);
    const goal = top - up * easeInOut(share);
    const last = Math.max(0, document.body.offsetHeight - innerHeight);
    const away = line.getBoundingClientRect().top + shift - goal;
    move(clamp(away, -scrollY, last - scrollY));
    if (share < 1) frame = requestAnimationFrame(hold);
    else letGo();
  };

  const hands = new AbortController();
  letGo = () => {
    letGo = () => {};
    hands.abort();
    cancelAnimationFrame(frame);
    const place = scrollY + shift;
    move(0);
    scrollToNow(place);
  };
  for (const type of ['wheel', 'touchmove', 'keydown']) {
    // First of all, so that whatever scrolls starts from the right place.
    addEventListener(type, () => letGo(), { signal: hands.signal, passive: true, capture: true });
  }
  frame = requestAnimationFrame(hold);
}
