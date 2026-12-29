import { parsePictures } from './cells';
import text from './folder.txt?raw';

const pictures = parsePictures(text);
export const { cols: FOLDER_COLS, rows: FOLDER_ROWS } = pictures[0];

/** The folder from closed to open. */
export const FOLDER_FRAMES = pictures.map(({ cells }) => cells);
