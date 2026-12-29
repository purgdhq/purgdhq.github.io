import { parseCells } from './cells';
import grids from './trash.txt?raw';

const grid = grids.trimEnd().split('\n\n');
export const TRASH_ROWS = grid[0].split('\n').length;

/** The Trash with no sheets in it, with one, and so on. */
export const TRASH_FRAMES = grid.map(parseCells);
