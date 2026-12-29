import type { Picture } from '../../engine/stage';
import { WordPicture } from './word-picture';

export const createFooter = (screen: HTMLElement): Picture[] => [new WordPicture(screen)];
