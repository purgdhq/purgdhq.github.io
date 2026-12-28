import type { Picture } from '../../engine/stage';
import { Deck } from './deck';
import { FolderPicture } from './folder-picture';
import { CleanPicture, ScanPicture } from './platter-picture';

export function createSteps(screen: HTMLElement): Picture[] {
  const deck = new Deck(screen);
  return [new ScanPicture(deck, 0), new FolderPicture(deck, 1), new CleanPicture(deck, 2)];
}
