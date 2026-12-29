import type { Letters } from '../../engine/letters';
import { between, shuffled } from '../../engine/math';
import type { Point } from './flight';

/** The shoulders, in cells of the picture. */
const SHOULDER = { left: 33.9, right: 49.5, row: 14.4 };
/** Where paths hang, in cells from a shoulder: how far to the side, and how far down. */
const NEAREST = 11;
const FARTHEST = 28;
const HIGHEST = 15.6;
const LOWEST = 30;
const ROW_HEIGHT = 4.7;

/** A place beside the penguin where a path can hang. */
export interface Perch {
  /** -1 is left of the penguin, 1 is right. */
  side: number;
  row: number;
}

/** In pixels from the corner of the canvas. */
export const shoulderOn = (side: number, { cell, rowHeight }: Letters): Point => ({
  x: (side < 0 ? SHOULDER.left : SHOULDER.right) * cell,
  y: SHOULDER.row * rowHeight,
});

export const sideOf = ({ x }: Point, { cell }: Letters) =>
  x < ((SHOULDER.left + SHOULDER.right) / 2) * cell ? -1 : 1;

/** A free perch and its middle, or nothing when all are taken. `canvasLeft` is where the canvas begins in the window. */
export function findPerch(
  element: HTMLElement,
  taken: Perch[],
  letters: Letters,
  canvasLeft: number,
): (Perch & { middle: Point }) | undefined {
  const { cell } = letters;
  const rowHeight = Math.max(ROW_HEIGHT, element.offsetHeight / cell + 1.5);
  const rows = 1 + Math.floor((LOWEST - HIGHEST) / rowHeight);
  const free = shuffled(rows * 2)
    .map((i) => ({ side: i < rows ? -1 : 1, row: i % rows }))
    .find(({ side, row }) => !taken.some((perch) => perch.side === side && perch.row === row));
  if (!free) return undefined;
  const { side, row } = free;
  const shoulder = shoulderOn(side, letters);
  const edge = canvasLeft + shoulder.x;
  const room = (side < 0 ? edge : innerWidth - edge) / cell;
  const aside = distanceAside(element.offsetWidth / cell / 2, room);
  const down = HIGHEST + row * rowHeight + between(-0.7, 0.7);
  return {
    side,
    row,
    middle: { x: shoulder.x + side * aside * cell, y: shoulder.y + down * cell },
  };
}

/** How far to the side it hangs, in cells. All of it stays in the window. */
function distanceAside(halfWidth: number, room: number): number {
  const nearest = NEAREST + halfWidth;
  const wanted = between(nearest, Math.max(nearest, FARTHEST - halfWidth));
  return Math.min(room - 0.6 - halfWidth, wanted);
}
