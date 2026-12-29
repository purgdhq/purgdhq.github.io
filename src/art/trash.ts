import { parsePictures } from './cells';
import text from './trash.txt?raw';

const pictures = parsePictures(text);
export const TRASH_ROWS = pictures[0].rows;

/** The Trash with no sheets in it, with one, and so on. */
export const TRASH_FRAMES = pictures.map(({ cells }) => cells);
