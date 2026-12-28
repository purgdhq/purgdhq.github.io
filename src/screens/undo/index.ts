import type { Picture } from '../../engine/stage';
import { UndoPicture } from './undo-picture';

export const createUndo = (screen: HTMLElement): Picture[] => [
  new UndoPicture(screen.querySelector<HTMLElement>('.calendar')!),
];
