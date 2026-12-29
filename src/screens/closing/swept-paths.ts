import type { Letters } from '../../engine/letters';
import { between, clamp, progress, randomWait, shuffled } from '../../engine/math';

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

/** The shoulders, in cells of the picture. */
const SHOULDER = { left: 33.9, right: 49.5, row: 14.4 };
/** Where paths hang, in cells from a shoulder: how far to the side, and how far down. */
const NEAREST = 11;
const FARTHEST = 28;
/** How far to the left the flippers reach, in cells from the shoulder. */
const REACH = 32;
const HIGHEST = 15.6;
const LOWEST = 30;
const ROW_HEIGHT = 4.7;
const FIRST_AT = 500;
/** The time between one that comes and the next. */
const SHORTEST_GAP_MS = 2200;
const AVERAGE_MORE_GAP_MS = 2600;
const MOST_MORE_GAP_MS = 9000;
/** How many there can be at the same time. */
const MOST = 3;

interface Path {
  element: HTMLElement;
  /** -1 is left of the penguin, 1 is right. */
  side: number;
  row: number;
  /** Where it comes from and where it hangs, in pixels from the corner of the canvas. */
  from: Point;
  rest: Point;
  /** How high it flies, in cells. */
  cruise: number;
  /** The turns it makes on its way, how wide and high they are, in cells, and where they begin. */
  circle: { turns: number; x: number; y: number; phase: number };
  startsAt: number;
  flyMs: number;
  /** The time of a wing beat. */
  flapMs: number;
  /** Where it is now, and how far it leans, in degrees. */
  at: Point;
  tilt: number;
  /** Set once a flipper has it. */
  caught: Catch | null;
}

interface Point {
  x: number;
  y: number;
}

/** From the shoulder: the angle in radians, 0 is straight down, and the distance in pixels. */
interface Catch {
  side: number;
  angle: number;
  distance: number;
  /** The angle to which the flipper has taken it. It never comes back out. */
  sweptTo: number;
}

/** Slows down before the end, like a bird that lands. */
const flight = (t: number) => 1.2 * t + 0.6 * t ** 2 - 0.8 * t ** 3;

/** A point on a Bézier curve. */
const curve = (t: number, a: number, b: number, c: number, d: number) => {
  const rest = 1 - t;
  return rest ** 3 * a + 3 * rest ** 2 * t * b + 3 * rest * t ** 2 * c + t ** 3 * d;
};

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
    return this.paths.some(({ startsAt, flyMs }) => now < startsAt + flyMs);
  }

  /** Whether something hangs there to be swept. */
  isReady(now: number): boolean {
    return this.paths.some(({ startsAt, flyMs }) => now >= startsAt + flyMs);
  }

  /** The flippers take everything in their reach, also what is still flying. */
  catchAll(): void {
    for (const path of this.paths) {
      if (path.caught || !this.isInReach(path)) continue;
      const side = path.at.x < ((SHOULDER.left + SHOULDER.right) / 2) * this.letters.cell ? -1 : 1;
      const shoulder = this.shoulder(side);
      const aside = Math.max(0, (path.at.x - shoulder.x) * side);
      const down = path.at.y - shoulder.y;
      const angle = Math.max(0.05, Math.atan2(aside, down));
      path.caught = { side, angle, distance: Math.hypot(aside, down), sweptTo: angle };
    }
  }

  /** Lets the next one come when it is time. Each has its own moment, side, place and speed. */
  letCome(now: number): void {
    if (now < this.nextAt || this.paths.length === MOST) return;
    this.nextAt = now + SHORTEST_GAP_MS + randomWait(AVERAGE_MORE_GAP_MS, MOST_MORE_GAP_MS);
    const element = this.createElement(this.nextName());
    const place = this.findPlace(element);
    if (!place) {
      element.remove();
      return;
    }
    const { cell } = this.letters;
    const { left } = this.canvas.getBoundingClientRect();
    const { side, row, down } = place;
    const shoulder = this.shoulder(side);
    const from = { x: -left - element.offsetWidth / 2, y: between(2, 14) * cell };
    this.paths.push({
      element,
      side,
      row,
      from,
      rest: {
        x: shoulder.x + side * this.placeAside(element, side) * cell,
        y: shoulder.y + down * cell,
      },
      at: from,
      tilt: 0,
      caught: null,
      cruise: between(6, 18),
      circle: {
        turns: between(0.7, 2.6) * (Math.random() < 0.5 ? -1 : 1),
        x: between(2, 11),
        y: between(3, 9),
        phase: between(0, Math.PI * 2),
      },
      startsAt: now,
      flyMs: between(7500, 13000),
      flapMs: between(170, 300),
    });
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
    const shoulder = this.shoulder(side);
    const x = shoulder.x + side * Math.sin(caught.sweptTo) * distance;
    const y = shoulder.y + Math.cos(caught.sweptTo) * distance;
    this.show(element, { x, y }, tilt, caught.sweptTo / angle);
  }

  private fly(path: Path, now: number): void {
    const { cell } = this.letters;
    const time = now - path.startsAt;
    const flown = flight(progress(time, 0, path.flyMs));
    const { x, y } = this.placeAt(path, flown);
    const ahead = this.placeAt(path, flown + 0.01);
    const isInAir = 1 - flown;
    const climb = clamp((ahead.y - y) / (4 * cell), -1, 1);
    /** Birds beat their wings for a while, and then glide. */
    const effort = 0.5 + 0.5 * Math.sin(time / (path.flapMs * 5));
    const flap = Math.sin(time / path.flapMs) * (0.2 + effort * isInAir * 0.7) * cell;
    path.at = { x, y: y + flap };
    path.tilt = climb * Math.min(1, isInAir * 4) * 12;
    this.show(path.element, path.at, path.tilt, 1);
  }

  private show({ style }: HTMLElement, { x, y }: Point, tilt: number, opacity: number): void {
    style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt}deg)`;
    style.opacity = String(opacity);
  }

  private shoulder(side: number): Point {
    const { cell, rowHeight } = this.letters;
    return {
      x: (side < 0 ? SHOULDER.left : SHOULDER.right) * cell,
      y: SHOULDER.row * rowHeight,
    };
  }

  private isInReach({ at }: Path): boolean {
    return at.x > this.shoulder(-1).x - REACH * this.letters.cell;
  }

  /** Where it is after a part of its flight. It wanders and circles most halfway. */
  private placeAt({ from, rest, cruise, circle }: Path, flown: number): Point {
    const { cell } = this.letters;
    const high = cruise * cell;
    const turn = circle.phase + flown * circle.turns * Math.PI * 2;
    const wide = Math.sin(clamp(flown) * Math.PI) * cell;
    return {
      x:
        curve(flown, from.x, (from.x + rest.x) / 2, rest.x, rest.x) +
        Math.cos(turn) * circle.x * wide,
      y: curve(flown, from.y, high, high, rest.y) + Math.sin(turn) * circle.y * wide,
    };
  }

  /** All names come by once, in a random order, before one comes again. */
  private nextName(): string {
    if (!this.names.length) this.names = shuffled(NAMES.length).map((i) => NAMES[i]);
    return this.names.pop()!;
  }

  /** A free row on one of the sides, or nothing when all are taken. */
  private findPlace(element: HTMLElement) {
    const rowHeight = Math.max(ROW_HEIGHT, element.offsetHeight / this.letters.cell + 1.5);
    const rows = 1 + Math.floor((LOWEST - HIGHEST) / rowHeight);
    const isFree = (side: number, row: number) =>
      !this.paths.some((path) => path.side === side && path.row === row);
    const free = shuffled(rows * 2)
      .map((i) => ({ side: i < rows ? -1 : 1, row: i % rows }))
      .find(({ side, row }) => isFree(side, row));
    return free && { ...free, down: HIGHEST + free.row * rowHeight + between(-0.7, 0.7) };
  }

  /** How far to the side it floats, in cells. All of it stays in the window. */
  private placeAside(element: HTMLElement, side: number): number {
    const { cell } = this.letters;
    const half = element.offsetWidth / cell / 2;
    const { left } = this.canvas.getBoundingClientRect();
    const shoulder = side < 0 ? left + SHOULDER.left * cell : left + SHOULDER.right * cell;
    const room = (side < 0 ? shoulder : innerWidth - shoulder) / cell - 0.6;
    const nearest = NEAREST + half;
    return Math.min(room - half, between(nearest, Math.max(nearest, FARTHEST - half)));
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
