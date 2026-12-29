import { parsePictures } from './cells';
import text from './objects.txt?raw';

/** A framed picture, a key, an hourglass and a plug. */
export const OBJECTS = parsePictures(text);
