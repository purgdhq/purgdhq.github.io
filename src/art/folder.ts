import { parseCells } from './cells';
import grids from './folder.txt?raw';

const grid = grids.trimEnd().split('\n\n');
const rows = grid[0].split('\n');
export const FOLDER_COLS = rows[0].length;
export const FOLDER_ROWS = rows.length;

/** The folder from closed to open. */
export const FOLDER_FRAMES = grid.map(parseCells);
