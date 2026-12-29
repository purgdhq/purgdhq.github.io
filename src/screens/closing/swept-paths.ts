import type { Letters } from '../../engine/letters';
import { between, easeOut, progress, randomWait, shuffled } from '../../engine/math';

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

/** The shoulders, in cells from the corner of the picture. */
const SHOULDER = { left: 33.9, right: 49.5, row: 14.4 };
/** Where paths float, in cells from a shoulder: how far to the side, and how far down. */
const NEAREST = 11;
const FARTHEST = 28;
const HIGHEST = 15.6;
const LOWEST = 30;
const ROW_HEIGHT = 4.7;
const FIRST_AT = 1200;
/** The time between one that comes and the next. */
const SHORTEST_GAP_MS = 250;
const AVERAGE_MORE_GAP_MS = 1700;
const MOST_MORE_GAP_MS = 6500;

interface Path {
  element: HTMLElement;
  /** -1 is left of the penguin, 1 is right. */
  side: number;
  row: number;
  /** From the shoulder: the angle in radians, 0 is straight down, and the distance in cells. */
  angle: number;
  distance: number;
  /** The angle to which a flipper has taken it. It never comes back out. */
  sweptTo: number;
  appearsAt: number;
  /** How far it floats down, in cells, and how long that takes. */
  fall: number;
  fallMs: number;
  swayMs: number;
}

/** Folder names that float down beside the penguin until a flipper takes them along. */
export class SweptPaths {
  private paths: Path[] = [];
  private names: string[] = [];
  private nextAt = FIRST_AT;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly letters: Letters,
  ) {}

  get isEmpty(): boolean {
    return this.paths.length === 0;
  }

  /** Lets the next one come when it is time. Each has its own moment, side, place and speed. */
  letCome(now: number): void {
    if (now < this.nextAt) return;
    this.nextAt = now + SHORTEST_GAP_MS + randomWait(AVERAGE_MORE_GAP_MS, MOST_MORE_GAP_MS);
    const element = this.createElement(this.nextName());
    const place = this.findPlace(element);
    if (!place) {
      element.remove();
      return;
    }
    const { side, row, down } = place;
    const aside = this.placeAside(element, side);
    const angle = Math.atan2(aside, down);
    this.paths.push({
      element,
      side,
      row,
      angle,
      distance: Math.hypot(aside, down),
      sweptTo: angle,
      appearsAt: now,
      fall: between(3, 10),
      fallMs: between(1400, 3200),
      swayMs: between(700, 1300),
    });
  }

  /** `flipperAngle` is that of the flippers, in radians from straight down. */
  move(now: number, flipperAngle: number): void {
    const { cell, rowHeight } = this.letters;
    for (const path of this.paths) {
      const { element, side, distance } = path;
      path.sweptTo = Math.min(path.sweptTo, Math.max(0, flipperAngle));
      const angle = path.sweptTo;
      const isCaught = angle < path.angle;
      const fallen = progress(now, path.appearsAt, path.fallMs);
      const drift = isCaught ? 0 : Math.sin((now - path.appearsAt) / path.swayMs) * 0.25;
      const shoulder = side < 0 ? SHOULDER.left : SHOULDER.right;
      const x = (shoulder + side * Math.sin(angle) * distance) * cell;
      const down = Math.cos(angle) * distance - (1 - easeOut(fallen)) * path.fall + drift;
      const y = SHOULDER.row * rowHeight + down * cell;
      element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      element.style.opacity = String(fallen * (angle / path.angle));
      if (angle === 0) element.remove();
    }
    this.paths = this.paths.filter(({ sweptTo }) => sweptTo > 0);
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

  isFalling(now: number): boolean {
    return this.paths.some(({ appearsAt, fallMs }) => now < appearsAt + fallMs);
  }
}
