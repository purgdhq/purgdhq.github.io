import { reducedMotion } from '../engine/css';
import { clamp } from '../engine/math';

const FULL_SCREEN_MS = 560;
/** Two screens and more, such as the way back to the top. */
const FAR_MS = 1200;
/** The soft end of a glide, in window heights. From here on the next swipe counts. */
const ARRIVING = 0.1;

/** What the page is doing right now. All ways to scroll read and change it. */
export const scrolling = {
  isGliding: false,
  /** Pixels per millisecond during a glide. */
  speed: 0,
  /** Where the last glide leads. */
  goal: 0,
  isDown: true,
  /** A finger is on the screen. */
  isHeld: false,
};

let frame = 0;

export const scrollToNow = (top: number) => scrollTo({ top, behavior: 'instant' });

const isArriving = () =>
  scrolling.isGliding && Math.abs(scrolling.goal - scrollY) < innerHeight * ARRIVING;

/** Where the page is for someone who scrolls on: when it has almost arrived, at its goal. */
export const scrollPlace = () => (isArriving() ? scrolling.goal : scrollY);

/** Whether a glide already leads there. */
export const isOnTheWay = (delta: number) =>
  scrolling.isGliding && !isArriving() && delta > 0 === scrolling.isDown;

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
  const screensAway = Math.abs(distance) / innerHeight;
  const duration =
    FULL_SCREEN_MS * clamp(screensAway, 0.5, 1) +
    (FAR_MS - FULL_SCREEN_MS) * clamp(screensAway - 1);
  const push = startSpeed && distance ? clamp((startSpeed * duration) / distance, -1.5, 4) : 1;
  const startedAt = performance.now();
  let position = 0;
  let steppedAt = startedAt;

  stopGliding();
  scrolling.isGliding = true;
  scrolling.goal = top;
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

/** Glides there, or jumps for people who have animations turned off. */
export const goTo = (top: number) => (reducedMotion.matches ? scrollToNow(top) : glideTo(top));
