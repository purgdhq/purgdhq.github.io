import type { Picture } from '../../engine/stage';
import { setUpCopying } from '../../engine/copy';
import { PenguinPicture } from './penguin-picture';

export function createClosing(screen: HTMLElement): Picture[] {
  setUpCopying(screen.querySelector('.command')!);
  return [new PenguinPicture(screen)];
}
