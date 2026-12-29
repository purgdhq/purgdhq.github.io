import { reducedMotion } from '../engine/css';
import { clamp } from '../engine/math';
import { glideTo, scrolling, scrollPlace, scrollToNow, stopGliding } from './glide';
import { canScrollInside, currentPlace, isZoomed, NUDGE, placesAround } from './places';
import { settleSoon } from './settle';

/** Pixels per millisecond. Slower than this is not a flick. */
const FLICK_SPEED = 0.2;
/** A finger that rests this long before it is lifted does not flick. */
const REST_MS = 80;

/** Undecided until the first move, because browsers let a page take over only then. */
type Owner = 'undecided' | 'browser' | 'page';

class Drag {
  private owner: Owner;
  private startY: number;
  private readonly startX: number;
  private startScroll = 0;
  private place = currentPlace();
  private distance = 0;
  private speed = 0;
  private movedAt = 0;

  constructor({ touches }: TouchEvent) {
    const isForBrowser = touches.length > 1 || reducedMotion.matches || isZoomed();
    this.owner = isForBrowser ? 'browser' : 'undecided';
    this.startX = touches[0].clientX;
    this.startY = touches[0].clientY;
  }

  move(event: TouchEvent): void {
    const { clientX, clientY } = event.touches[0];
    if (this.owner === 'undecided') this.decide(event, clientX, clientY);
    if (this.owner !== 'page') return;
    event.preventDefault();
    const distance = this.startY - clientY;
    const elapsed = event.timeStamp - this.movedAt;
    if (elapsed > 0) this.speed = this.speed * 0.4 + ((distance - this.distance) / elapsed) * 0.6;
    this.distance = distance;
    this.movedAt = event.timeStamp;
    const { start, end, previous = start, next = end } = this.place;
    scrollToNow(clamp(this.startScroll + distance, previous, next));
  }

  /** Glides on from where the finger was lifted. */
  end(event: TouchEvent): void {
    if (this.owner !== 'page') {
      settleSoon();
      return;
    }
    this.owner = 'browser';
    const isResting = event.timeStamp - this.movedAt > REST_MS;
    const flick = isResting || Math.abs(this.speed) < FLICK_SPEED ? 0 : this.speed;
    scrolling.isDown = (flick || this.distance) > 0;
    const around = placesAround();
    if (!around) return;
    const { above, below } = around;
    const caughtGlide = this.startScroll > above + 1 && this.startScroll < below - 1;
    const goesBack = !caughtGlide && Math.abs(this.distance) <= NUDGE;
    glideTo(scrolling.isDown === goesBack ? above : below, goesBack ? 0 : flick);
  }

  private decide(event: TouchEvent, x: number, y: number): void {
    const delta = this.startY - y;
    if (!delta && x === this.startX) return;
    const from = scrollPlace();
    this.place = currentPlace(from);
    const isVertical = Math.abs(delta) >= Math.abs(x - this.startX);
    const goal = delta > 0 ? this.place.next : this.place.previous;
    const isOurs =
      event.cancelable &&
      isVertical &&
      !canScrollInside(this.place, delta, from) &&
      goal !== undefined;
    this.owner = isOurs ? 'page' : 'browser';
    if (!isOurs) return;
    stopGliding();
    this.startScroll = scrollY;
    this.startY = y;
    this.movedAt = event.timeStamp;
  }
}

/** The page follows the finger, also during a glide. */
export function followFinger(): void {
  let drag: Drag | null = null;
  addEventListener(
    'touchstart',
    (event) => {
      scrolling.isHeld = true;
      drag = new Drag(event);
    },
    { passive: true },
  );
  addEventListener('touchmove', (event) => drag?.move(event), { passive: false });
  const lift = (event: TouchEvent) => {
    scrolling.isHeld = event.touches.length > 0;
    if (scrolling.isHeld) settleSoon();
    else drag?.end(event);
  };
  addEventListener('touchend', lift, { passive: true });
  addEventListener('touchcancel', lift, { passive: true });
}
