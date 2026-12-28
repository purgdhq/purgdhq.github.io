import { ITEMS, megabytes } from '../../data/items';
import { cssLength, reducedMotion } from '../../engine/css';
import { Letters } from '../../engine/letters';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import { ALL_GROWN_AT, Bar, type Chart } from './bar';
import type { Card } from './card';

/** Five bars as tall as the sizes. A click on one lights it, dims the others and opens the card. */
export class BarChart implements Picture {
  readonly canvas: HTMLCanvasElement;
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly bars: Bar[];
  private readonly chart: Chart = { pitch: 1, rows: 1 };
  private picked: Bar | null = null;
  private hovered: Bar | null = null;

  constructor(
    private readonly element: HTMLElement,
    private readonly card: Card,
  ) {
    this.canvas = element.querySelector('canvas')!;
    this.letters = new Letters(this.canvas, 134, 1.4);
    this.pointer = new Pointer(this.letters);
    const template = element.querySelector('template')!;
    this.bars = ITEMS.map((item, i) => new Bar(item, i, template));
    element.prepend(...this.bars.map((bar) => bar.element));
    this.listen();
  }

  fit(): void {
    const { canvas, letters, bars, chart } = this;
    const { clientWidth: width, clientHeight: height } = canvas;
    const isTall = height > width * 0.8;
    const cols = width / cssLength(canvas, '--cell');
    chart.pitch = Math.max(8, Math.round((cols + 1) / bars.length));
    letters.cols = chart.pitch * bars.length - 1;
    letters.fit();
    chart.rows = Math.ceil(height / letters.rowHeight);
    this.element.style.columnGap = `${letters.cell}px`;

    const seenHeight = height - parseFloat(getComputedStyle(this.element).paddingBottom);
    const pixelsPerMegabyte =
      (seenHeight * (isTall ? 0.8 : 0.66)) / Math.max(...ITEMS.map(megabytes));
    for (const bar of bars) {
      const barHeight = megabytes(bar.item) * pixelsPerMegabyte;
      bar.top = Math.round((seenHeight - barHeight) / letters.rowHeight);
    }
  }

  draw(ms: number, elapsed: number): boolean {
    this.letters.clear();
    for (const bar of this.bars) bar.draw(this.letters, this.pointer, this.chart, ms, elapsed);
    this.letters.show();
    return (
      ms < ALL_GROWN_AT || this.pointer.at !== null || this.bars.some((bar) => bar.isLightingUp)
    );
  }

  drawStill(): void {
    this.draw(1e6, 1e6);
  }

  private listen(): void {
    for (const bar of this.bars) {
      const { element } = bar;
      element.addEventListener('click', () => this.toggle(bar));
      element.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') this.hover(bar);
      });
      element.addEventListener('pointerleave', () => this.hover(null));
    }
    document.addEventListener('click', (event) => {
      if (!(event.target as Element).closest('.bar, .card')) this.pick(null);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.pick(null);
    });
  }

  private toggle(bar: Bar): void {
    const isPicked = this.picked === bar;
    if (isPicked) this.hovered = null;
    this.pick(isPicked ? null : bar);
  }

  private pick(bar: Bar | null): void {
    this.picked = bar;
    if (bar) this.card.open(bar.item);
    else this.card.close();
    this.update();
  }

  private hover(bar: Bar | null): void {
    this.hovered = bar;
    this.update();
  }

  private update(): void {
    const focused = this.hovered ?? this.picked;
    for (const bar of this.bars) {
      bar.isPicked = bar === this.picked;
      bar.element.classList.toggle('is-dimmed', focused !== null && focused !== bar);
      bar.element.setAttribute('aria-expanded', String(bar.isPicked));
    }
    if (reducedMotion.matches) this.drawStill();
  }
}
