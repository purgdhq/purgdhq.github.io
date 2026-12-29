import { parsePictures } from './cells';
import text from './word.txt?raw';

/** The word "purgd" with its shadow, for wide windows and for phones. */
export const [WIDE_WORD, SMALL_WORD] = parsePictures(text);
