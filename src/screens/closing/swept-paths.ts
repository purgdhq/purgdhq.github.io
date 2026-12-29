import type { Letters } from '../../engine/letters';
import { between, randomWait, shuffled } from '../../engine/math';
import { follow, hasLanded, planFlight, type Flight, type Point } from './flight';
import { findPerch, shoulderOn, sideOf, type Perch } from './perches';

/** Real folders with files that programs make again, in the home folder. */
const NAMES = [
  '.cache/pip',
  '.npm/_cacache',
  '.gradle/caches',
  '.cache/uv',
  'go/pkg/mod',
  '.cache/go-build',
  '.cache/yarn',
  '.cargo/registry',
  '.cache/thumbnails',
  '.cache/mozilla',
  '.cache/spotify',
];

/** The flippers wide open, in radians from straight down. */
const WIDE_ANGLE = (70 * Math.PI) / 180;

/** How far to the left the flippers reach, in cells from the shoulder. */
const REACH = 32;
const FIRST_AT = 500;
/** The time between one that comes and the next. */
const SHORTEST_GAP_MS = 2200;
const AVERAGE_MORE_GAP_MS = 2600;
const MOST_MORE_GAP_MS = 9000;
/** How many there can be at the same time. */
const MOST = 3;

interface Path {
  element: HTMLElement;
  perch: Perch;
  flight: Flight;
  /** Where it is now, and how far it leans, in degrees. */
  at: Point;
  tilt: number;
  /** Set once a flipper has it. */
  caught: Catch | null;
}

/** From the shoulder: the angle in radians, 0 is straight down, and the distance in pixels. */
interface Catch {
  side: number;
  angle: number;
  distance: number;
  /** The angle to which the flipper has taken it. It never comes back out. */
  sweptTo: number;
}

/** Folder names that fly in from the left like birds, and hang beside the penguin until a flipper takes them along. */
export class SweptPaths {
  private paths: Path[] = [];
  private names: string[] = [];
  private nextAt = FIRST_AT;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly letters: Letters,
  ) {}

  isFlying(now: number): boolean {
    return this.paths.some(({ flight }) => !hasLanded(flight, now));
  }

  /** Whether something hangs there to be swept. */
  isReady(now: number): boolean {
    return this.paths.some(({ flight }) => hasLanded(flight, now));
  }

  /** The flippers take everything in their reach, also what is still flying. */
  catchAll(): void {
    for (const path of this.paths) {
      if (path.caught || !this.isInReach(path)) continue;
      const side = sideOf(path.at, this.letters);
      const shoulder = shoulderOn(side, this.letters);
      const aside = Math.max(0, (path.at.x - shoulder.x) * side);
      const down = path.at.y - shoulder.y;
      const angle = Math.max(0.05, Math.atan2(aside, down));
      path.caught = { side, angle, distance: Math.hypot(aside, down), sweptTo: angle };
    }
  }

  /** Lets the next one come when it is time. */
  letCome(now: number): void {
    if (now < this.nextAt || this.paths.length === MOST) return;
    this.nextAt = now + SHORTEST_GAP_MS + randomWait(AVERAGE_MORE_GAP_MS, MOST_MORE_GAP_MS);
    const element = this.createElement(this.nextName());
    const { left } = this.canvas.getBoundingClientRect();
    const taken = this.paths.map(({ perch }) => perch);
    const perch = findPerch(element, taken, this.letters, left);
    if (!perch) {
      element.remove();
      return;
    }
    const from = { x: -left - element.offsetWidth / 2, y: between(2, 14) * this.letters.cell };
    const flight = planFlight(from, perch.middle, now);
    this.paths.push({ element, perch, flight, at: from, tilt: 0, caught: null });
  }

  /** `open` is how far the flippers are open: 1 is wide, 0 straight down, and less is folded. */
  move(now: number, open: number): void {
    for (const path of this.paths) {
      if (path.caught) this.sweep(path, path.caught, open);
      else this.fly(path, now);
    }
    this.paths = this.paths.filter(({ element }) => element.isConnected);
  }

  private sweep({ element, tilt }: Path, caught: Catch, open: number): void {
    const { side, angle, distance } = caught;
    const flipper = Math.max(angle, WIDE_ANGLE) * Math.max(0, open);
    caught.sweptTo = Math.min(caught.sweptTo, flipper);
    if (caught.sweptTo === 0) {
      element.remove();
      return;
    }
    const shoulder = shoulderOn(side, this.letters);
    const x = shoulder.x + side * Math.sin(caught.sweptTo) * distance;
    const y = shoulder.y + Math.cos(caught.sweptTo) * distance;
    this.show(element, { x, y }, tilt, caught.sweptTo / angle);
  }

  private fly(path: Path, now: number): void {
    Object.assign(path, follow(path.flight, now, this.letters.cell));
    this.show(path.element, path.at, path.tilt, 1);
  }

  private show({ style }: HTMLElement, { x, y }: Point, tilt: number, opacity: number): void {
    style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt}deg)`;
    style.opacity = String(opacity);
  }

  private isInReach({ at }: Path): boolean {
    return at.x > shoulderOn(-1, this.letters).x - REACH * this.letters.cell;
  }

  /** All names come by once, in a random order, before one comes again. */
  private nextName(): string {
    if (!this.names.length) this.names = shuffled(NAMES.length).map((i) => NAMES[i]);
    return this.names.pop()!;
  }

  private createElement(name: string): HTMLElement {
    const element = document.createElement('span');
    element.className = 'swept';
    element.textContent = name;
    element.ariaHidden = 'true';
    this.canvas.before(element);
    return element;
  }
}
