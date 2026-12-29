import { parsePictures } from './cells';
import text from './penguin.txt?raw';

const pictures = parsePictures(text);
export const { cols: PENGUIN_COLS, rows: PENGUIN_ROWS } = pictures[0];

/** The penguin from flippers folded over its belly to flippers wide open. */
export const PENGUIN_FRAMES = pictures.map(({ cells }) => cells);
