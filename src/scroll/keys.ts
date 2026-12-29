import { reducedMotion } from '../engine/css';
import { glideTo, isOnTheWay, scrolling, scrollPlace } from './glide';
import { canScrollInside, currentPlace, isZoomed, lastPlace } from './places';

const DOWN = ['ArrowDown', 'PageDown', ' '];
const UP = ['ArrowUp', 'PageUp'];

function directionOf({ key, shiftKey }: KeyboardEvent): number {
  if (UP.includes(key) || (key === ' ' && shiftKey)) return -1;
  return DOWN.includes(key) ? 1 : 0;
}

/** Whether the focused element does something with the key itself. */
const isTaken = ({ key, target }: KeyboardEvent) =>
  key === ' ' && (target as Element).closest('button, summary') !== null;

/** The keys that scroll lead one place further, like a swipe. Home and End go all the way. */
export function handleKey(event: KeyboardEvent): void {
  const hasModifier = event.ctrlKey || event.altKey || event.metaKey;
  if (hasModifier || isTaken(event) || reducedMotion.matches || isZoomed()) return;

  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    glideTo(event.key === 'Home' ? 0 : lastPlace());
    return;
  }

  const direction = directionOf(event);
  if (!direction) return;
  const place = currentPlace(scrollPlace());
  if (!scrolling.isGliding && canScrollInside(place, direction)) return;
  event.preventDefault();
  const goal = direction > 0 ? place.next : place.previous;
  if (goal !== undefined && !isOnTheWay(direction)) glideTo(goal);
}
