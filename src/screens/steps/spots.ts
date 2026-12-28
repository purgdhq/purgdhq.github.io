const RADIANS = Math.PI / 180;
export const REMEMBERED_MS = 5000;

/** Something that lies on the platter. */
export interface Spot {
  id: number;
  /** Where it lies on the platter, in degrees. */
  angle: number;
  x: number;
  y: number;
  size: number;
  /** Only the visitor can decide about this one. */
  isAmber: boolean;
}

const PLACES = [
  { angle: 22, radius: 14, size: 2.4 },
  { angle: 40, radius: 21, size: 3.1 },
  { angle: 68, radius: 13, size: 1.9 },
  { angle: 84, radius: 20, size: 3.4 },
  { angle: 112, radius: 16, size: 2.6 },
  { angle: 130, radius: 22, size: 2 },
  { angle: 156, radius: 14, size: 2.9 },
  { angle: 176, radius: 20, size: 4.4, isAmber: true },
  { angle: 206, radius: 13, size: 2.1 },
  { angle: 222, radius: 21, size: 3.3 },
  { angle: 246, radius: 16, size: 2.4 },
  { angle: 266, radius: 21.5, size: 2.7 },
  { angle: 288, radius: 14, size: 3 },
  { angle: 310, radius: 20, size: 3.5 },
  { angle: 334, radius: 15, size: 2.2 },
];

export const SPOTS: Spot[] = PLACES.map(({ angle, radius, size, isAmber = false }, id) => ({
  id,
  angle,
  x: radius * Math.cos(angle * RADIANS),
  y: radius * Math.sin(angle * RADIANS),
  size: size * 1.25,
  isAmber,
}));

/** How far a place is from the middle of a spot: 0 there, and 1 at its edge, which is uneven like that of a patch. */
export function distanceIn(spot: Spot, x: number, y: number): number {
  const dx = x - spot.x;
  const dy = y - spot.y;
  const distance = Math.hypot(dx, dy);
  if (distance >= spot.size * 1.1) return Infinity;
  return distance / (spot.size * (0.85 + 0.25 * Math.sin(3 * Math.atan2(dy, dx) + spot.id)));
}

export const spotAt = (x: number, y: number) => SPOTS.find((spot) => distanceIn(spot, x, y) < 1);

/** Which spots the visitor has touched. They stay so for a while. */
export class TouchedSpots {
  private readonly touchedAt = SPOTS.map(() => -Infinity);

  touch(spot: Spot, at: number): void {
    this.touchedAt[spot.id] = at;
  }

  has(spot: Spot, now: number): boolean {
    const age = this.age(spot, now);
    return age >= 0 && age < REMEMBERED_MS;
  }

  /** Milliseconds since the last touch. */
  age(spot: Spot, now: number): number {
    return now - this.touchedAt[spot.id];
  }
}
