import type { Picture } from '../../engine/stage';
import { Wall } from './wall';

export const createNames = (screen: HTMLElement): Picture[] => [
  new Wall(screen.querySelector('canvas')!),
];
