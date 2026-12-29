import { between, clamp, progress } from '../../engine/math';

export interface Point {
  x: number;
  y: number;
}

/** One way through the air, like that of a bird. Points are in pixels from the corner of the canvas. */
export interface Flight {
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
}

/** A flight with its own height, turns and speed. */
export const planFlight = (from: Point, rest: Point, now: number): Flight => ({
  from,
  rest,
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

export const hasLanded = ({ startsAt, flyMs }: Flight, now: number) => now >= startsAt + flyMs;

/** Slows down before the end, like a bird that lands. */
const shareFlown = (t: number) => 1.2 * t + 0.6 * t ** 2 - 0.8 * t ** 3;

/** A point on a Bézier curve. */
const curve = (t: number, a: number, b: number, c: number, d: number) => {
  const rest = 1 - t;
  return rest ** 3 * a + 3 * rest ** 2 * t * b + 3 * rest * t ** 2 * c + t ** 3 * d;
};

/** Where it is after a part of its flight. It wanders and circles most halfway. */
function pointAt({ from, rest, cruise, circle }: Flight, flown: number, cell: number): Point {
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

/** Where it is now, and how far it leans, in degrees. */
export function follow(flight: Flight, now: number, cell: number): { at: Point; tilt: number } {
  const time = now - flight.startsAt;
  const flown = shareFlown(progress(time, 0, flight.flyMs));
  const { x, y } = pointAt(flight, flown, cell);
  const ahead = pointAt(flight, flown + 0.01, cell);
  const isInAir = 1 - flown;
  const climb = clamp((ahead.y - y) / (4 * cell), -1, 1);
  /** Birds beat their wings for a while, and then glide. */
  const effort = 0.5 + 0.5 * Math.sin(time / (flight.flapMs * 5));
  const flap = Math.sin(time / flight.flapMs) * (0.2 + effort * isInAir * 0.7) * cell;
  return { at: { x, y: y + flap }, tilt: climb * Math.min(1, isInAir * 4) * 12 };
}
