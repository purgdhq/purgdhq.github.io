import { reducedMotion } from '../engine/css';
import { glideTo, isArriving, scrolling, scrollPlace, scrollToNow } from './glide';
import { canScrollInside, currentPlace, NUDGE } from './places';

const LINE_HEIGHT = 16;
const NEW_SWIPE_PAUSE_MS = 200;

/** One swipe on a touchpad or one turn of the wheel, with the events a touchpad keeps sending afterwards. */
interface Swipe {
  distance: number;
  lastDelta: number;
  lastAt: number;
  /** What it was for is done: the rest of it is ignored. */
  isUsed: boolean;
  changedPlace: boolean;
}

const newSwipe = (): Swipe => ({
  distance: 0,
  lastDelta: 0,
  lastAt: -Infinity,
  isUsed: false,
  changedPlace: false,
});

let swipe = newSwipe();

function isNewSwipe(delta: number, now: number): boolean {
  const isAfterPause = now - swipe.lastAt > NEW_SWIPE_PAUSE_MS;
  const isTurn = delta * swipe.distance < 0;
  const isSuddenPush = Math.abs(delta) > swipe.lastDelta * 2 + 20;
  return isAfterPause || isTurn || isSuddenPush;
}

/** One swipe leads one place further, however hard it was. */
export function handleWheel(event: WheelEvent): void {
  const isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
  if (event.ctrlKey || reducedMotion.matches || !event.deltaY || isSideways) return;

  const delta = event.deltaMode ? event.deltaY * LINE_HEIGHT : event.deltaY;
  const now = performance.now();
  if (isNewSwipe(delta, now)) swipe = newSwipe();
  swipe.lastAt = now;
  swipe.lastDelta = Math.abs(delta);
  swipe.distance += delta;

  const place = currentPlace(scrollPlace());
  if (!scrolling.isGliding && !swipe.changedPlace && canScrollInside(place, delta)) {
    swipe.isUsed = true;
    const edge = delta > 0 ? place.end : place.start;
    if (Math.abs(delta) < Math.abs(edge - scrollY)) return;
    event.preventDefault();
    scrollToNow(edge);
    return;
  }

  event.preventDefault();
  const isOnTheWay = scrolling.isGliding && !isArriving() && delta > 0 === scrolling.isDown;
  if (swipe.isUsed || Math.abs(swipe.distance) <= NUDGE || isOnTheWay) return;
  swipe.isUsed = true;
  const goal = delta > 0 ? place.next : place.previous;
  if (goal === undefined) return;
  swipe.changedPlace = true;
  glideTo(goal);
}
