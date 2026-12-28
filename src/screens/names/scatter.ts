import { shuffled } from '../../engine/math';
import { type Label, LABEL_ROWS } from './label';

/** Random places on a tall wall, new on every visit but the same after a resize. */
export class Scatter {
  private readonly order: number[];
  private readonly across: number[];
  private readonly gaps: number[];

  constructor(count: number) {
    this.order = shuffled(count);
    this.across = shuffled(count).map((i) => (i + Math.random() * 0.8) / count);
    this.gaps = Array.from({ length: count + 1 }, () => 0.15 + Math.random());
  }

  place(labels: Label[], cols: number, rows: number): void {
    const height = LABEL_ROWS + 1;
    const freeRows = Math.max(0, rows - height * labels.length - 1);
    const rowsPerGap = freeRows / this.gaps.reduce((sum, gap) => sum + gap);
    let top = 1;
    this.order.forEach((i, position) => {
      const label = labels[i];
      top += this.gaps[position] * rowsPerGap;
      label.x = 1 + Math.round(this.across[position] * (cols - label.width - 2));
      label.y = Math.round(top);
      top += height;
    });
  }
}
