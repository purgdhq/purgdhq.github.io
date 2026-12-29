import { PENGUIN_FRAMES } from '../../art/penguin';
import { hash } from '../../engine/math';

/** Where the penguin stands, in cells of its picture. */
const CENTER = { x: 45, y: 49.5 };
const RADIUS = { x: 27, y: 4.6 };
const ROWS = 54;

const cellKey = (x: number, y: number) => y * 1000 + x;
const penguin = new Set(PENGUIN_FRAMES[0].map(({ x, y }) => cellKey(x, y)));

/** A patch of ground around its feet, that thins out and fades towards the edge. */
export const GROUND = Array.from({ length: ROWS * 100 }, (_, i) => {
  const x = i % 100;
  const y = Math.floor(i / 100);
  const near = 1 - Math.hypot((x - CENTER.x) / RADIUS.x, (y - CENTER.y) / RADIUS.y);
  return { x, y, near, light: 0.12 + near * 0.55 };
}).filter(({ x, y, near }) => near > hash(x, y) * 0.55 && !penguin.has(cellKey(x, y)));
