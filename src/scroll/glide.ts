import { clamp } from '../engine/math';

const FULL_SCREEN_MS = 1300;

/** What the page is doing right now. All ways to scroll read and change it. */
export const scrolling = {
  isGliding: false,
  /** Pixels per millisecond during a glide. */
  speed: 0,
  isDown: true,
  /** A finger is on the screen. */
  isHeld: false,
};

let frame = 0;

export const scrollToNow = (top: number) => scrollTo({ top, behavior: 'instant' });

/** Ends softly. `push` is the speed at the start: 1 for a page that stood still. */
const glideCurve = (t: number, push: number) => 1 - (1 - t) ** 3 * (1 + (3 - push) * t);

export function stopGliding(): void {
  cancelAnimationFrame(frame);
  scrolling.isGliding = false;
  scrolling.speed = 0;
}

/** Glides to a place in the page. A page that already moves goes on from its speed, without a jolt. */
export function glideTo(top: number, startSpeed = scrolling.speed): void {
  const from = scrollY;
  const distance = top - from;
  const duration = FULL_SCREEN_MS * clamp(Math.abs(distance) / innerHeight, 0.5, 1);
  const push = startSpeed && distance ? clamp((startSpeed * duration) / distance, -1.5, 4) : 1;
  const startedAt = performance.now();
  let position = 0;
  let steppedAt = startedAt;

  stopGliding();
  scrolling.isGliding = true;
  scrolling.isDown = distance > 0;

  const step = (now: number) => {
    const t = clamp((now - startedAt) / duration);
    const next = glideCurve(t, push);
    if (t) scrolling.speed = (distance * (next - position)) / Math.max(1, now - steppedAt);
    position = next;
    steppedAt = now;
    scrollToNow(from + distance * position);
    if (t < 1) frame = requestAnimationFrame(step);
    else stopGliding();
  };
  frame = requestAnimationFrame(step);
}
