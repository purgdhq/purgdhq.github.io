import type { Picture } from '../../engine/stage';
import { Terminal } from './terminal';

export const createDemo = (screen: HTMLElement): Picture[] => [new Terminal(screen)];
