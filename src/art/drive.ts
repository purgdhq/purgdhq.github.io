import { type Cell, parseCells } from './cells';
import grid from './drive.txt?raw';

const PLATTER_CENTER = { x: 27.87, y: 12.34 };
/** The platter is seen from an angle: a row counts as this many columns. */
const PLATTER_TILT = 2.01;

const rows = grid.trimEnd().split('\n');
export const DRIVE_COLS = rows[0].length;
export const DRIVE_ROWS = rows.length;

/** Turns a place in the picture into one on the platter: the distance from its center, and the angle in radians. */
export function onPlatter(x: number, y: number): { radius: number; angle: number } {
  const dx = x - PLATTER_CENTER.x;
  const dy = (y - PLATTER_CENTER.y) * PLATTER_TILT;
  return { radius: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
}

export type DriveCell = Cell & ReturnType<typeof onPlatter>;

export const DRIVE: DriveCell[] = parseCells(grid).map((cell) => ({
  ...cell,
  ...onPlatter(cell.x, cell.y),
}));
