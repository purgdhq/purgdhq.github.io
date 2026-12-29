import { overflow, pageTop, screens, type Screen } from '../engine/screens';

/** Swipes shorter than this many pixels don't leave a place. */
export const NUDGE = 40;

/** A place where the page can rest: a screen, or one card of the deck. Only a screen taller than the window has two ends. */
interface Place {
  element: HTMLElement;
  start: number;
  end: number;
}

interface CurrentPlace extends Place {
  previous?: number;
  next?: number;
}

/** Where a card of the deck lies on top. */
const stopTop = (screen: Screen, stop: HTMLElement) =>
  pageTop(screen) + overflow(screen) + stop.offsetTop;

/** Where the page has to be to show a screen, or a card of the deck. */
export function placeOf(screen: Screen, target: HTMLElement): number {
  const isCard = target !== screen.element && target.offsetTop > 0;
  return isCard ? stopTop(screen, target) : pageTop(screen);
}

function allPlaces(): Place[] {
  return screens.flatMap((screen) => {
    const start = pageTop(screen);
    const end = start + overflow(screen);
    const stops = [...screen.element.querySelectorAll<HTMLElement>('.stop')]
      .filter((stop) => stop.offsetTop > 0)
      .map((stop) => {
        const top = stopTop(screen, stop);
        return { element: stop, start: top, end: top };
      });
    return [{ element: screen.element, start, end }, ...stops];
  });
}

export const lastPlace = () => allPlaces().at(-1)!.start;

/** The place that is being read at `y`, and where a step up or down leads. */
export function currentPlace(y = scrollY): CurrentPlace {
  const places = allPlaces();
  const i = Math.max(0, places.filter(({ start }) => y >= start - 1).length - 1);
  const isLeaving = y > places[i].end + 1;
  return {
    ...places[i],
    previous: isLeaving ? places[i].end : places[i - 1]?.end,
    next: places[i + 1]?.start,
  };
}

/** The two places the page is between, or null when it rests on one. */
export function placesAround(): { above: number; below: number } | null {
  const { end, next } = currentPlace();
  if (next === undefined || scrollY <= end + 1 || scrollY >= next - 1) return null;
  return { above: end, below: next };
}

/** Whether a screen taller than the window has more to show in that direction. */
export const canScrollInside = ({ start, end }: Place, delta: number, y = scrollY) =>
  delta > 0 ? y < end - 1 : y > start + 1 && y <= end + 1;

export const isZoomed = () => (visualViewport?.scale ?? 1) > 1.01;
