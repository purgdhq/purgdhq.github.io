import type { Picture } from '../../engine/stage';
import { BarChart } from './bar-chart';
import { Card } from './card';

export function createVerdicts(screen: HTMLElement): Picture[] {
  const card = new Card(screen.querySelector('.card')!);
  return [new BarChart(screen.querySelector('.chart')!, card)];
}
