import { parsePictures } from './cells';
import text from './bot.txt?raw';

/** The bot that Claude Code shows when it starts. */
export const [BOT] = parsePictures(text);
