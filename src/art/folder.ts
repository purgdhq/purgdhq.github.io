import { parseCells } from './cells';
import grids from './folder.txt?raw';

const grid = grids.trimEnd().split('\n\n');
export const FOLDER_ROWS = grid[0].split('\n').length;

/** The folder from closed to open. */
export const FOLDER_FRAMES = grid.map(parseCells);
