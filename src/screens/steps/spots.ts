const RADIANS = Math.PI / 180;
const REMEMBERED_MS = 5000;

/** Something that lies on the platter. */
export interface Spot {
  id: number;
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
  x: radius * Math.cos(angle * RADIANS),
  y: radius * Math.sin(angle * RADIANS),
  size: size * 1.25,
  isAmber,
}));

/** The spot at a place on the platter. Their edges are uneven, so that they look like patches. */
export const spotAt = (x: number, y: number) =>
  SPOTS.find((spot) => {
    const dx = x - spot.x;
    const dy = y - spot.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= spot.size * 1.1) return false;
    return distance < spot.size * (0.85 + 0.25 * Math.sin(3 * Math.atan2(dy, dx) + spot.id));
  });

/** Which spots the visitor has touched. They stay so for a while. */
export class TouchedSpots {
  private readonly touchedAt = SPOTS.map(() => -Infinity);

  touch(spot: Spot, at: number): void {
    this.touchedAt[spot.id] = at;
  }

  has(spot: Spot, now: number): boolean {
    const age = now - this.touchedAt[spot.id];
    return age >= 0 && age < REMEMBERED_MS;
  }
}
