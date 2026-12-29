import { formatSize, type Item, needsLook } from '../../data/items';
import { GREEN, INK, pathGlyph } from '../../engine/glyphs';
import type { Letters } from '../../engine/letters';
import { easeOut, hash, progress } from '../../engine/math';
import type { Pointer } from '../../engine/pointer';

const FIRST_AT = 150;
const NEXT_MS = 130;
/** The amber one comes last. */
const AMBER_DELAY = 600;
const GROW_MS = 800;
const LIGHT_UP_MS = 180;
export const ALL_GROWN_AT = FIRST_AT + 4 * NEXT_MS + AMBER_DELAY + GROW_MS + 200;

/** Where the bars stand on the canvas, in letters. */
export interface Chart {
  /** From one bar to the next. */
  pitch: number;
  rows: number;
}

/** One item as a bar as tall as its size. The page draws its shape, and the canvas the letters in it. */
export class Bar {
  readonly element: HTMLButtonElement;
  /** The row where it ends when it has grown. */
  top = 0;
  isPicked = false;
  private readonly sizeElement: HTMLElement;
  private readonly isAmber: boolean;
  private readonly growsAt: number;
  private light = 0;
  private height = -1;

  constructor(
    readonly item: Item,
    private readonly index: number,
    template: HTMLTemplateElement,
  ) {
    const copy = template.content.cloneNode(true) as DocumentFragment;
    this.element = copy.querySelector('button')!;
    this.element.querySelector('.name')!.textContent = item.name;
    this.element.querySelector('.note')!.textContent = item.note;
    this.sizeElement = this.element.querySelector('.size')!;
    this.sizeElement.textContent = formatSize(item);
    this.element.setAttribute('aria-label', `${item.name}, ${formatSize(item)}. Explain it`);
    this.isAmber = needsLook(item);
    this.element.classList.toggle('is-amber', this.isAmber);
    this.growsAt = FIRST_AT + index * NEXT_MS + (this.isAmber ? AMBER_DELAY : 0);
  }

  get isLightingUp(): boolean {
    return Math.abs(this.light - Number(this.isPicked)) > 0.01;
  }

  draw(letters: Letters, pointer: Pointer, chart: Chart, ms: number, elapsed: number): void {
    const grown = easeOut(progress(ms, this.growsAt, GROW_MS));
    const counted = easeOut(progress(ms, this.growsAt + 100, GROW_MS + 100));
    this.light += (Number(this.isPicked) - this.light) * (1 - Math.exp(-elapsed / LIGHT_UP_MS));
    this.resize(letters, grown, counted);
    if (grown) this.drawLetters(letters, pointer, chart, ms, grown);
  }

  private resize(letters: Letters, grown: number, counted: number): void {
    const height = (letters.canvas.clientHeight - this.top * letters.rowHeight) * grown;
    if (height !== this.height) {
      this.height = height;
      this.element.style.height = `${height}px`;
      this.element.style.opacity = grown ? '' : '0';
    }
    const size = formatSize(this.item, counted);
    if (this.sizeElement.textContent !== size) this.sizeElement.textContent = size;
  }

  private drawLetters(
    letters: Letters,
    pointer: Pointer,
    chart: Chart,
    ms: number,
    grown: number,
  ): void {
    const { top, isAmber, light } = this;
    const beat = Math.floor(ms / 120);
    const flicker = Math.floor(ms / 900) * 17;
    const fullRows = chart.rows - top;
    const firstRow = Math.max(chart.rows - Math.floor(fullRows * grown), top) + 1;
    const left = this.index * chart.pitch;
    for (let y = firstRow; y < chart.rows; y++) {
      const row = y - top - 1;
      for (let x = left + 1; x < left + chart.pitch - 2; x++) {
        const luck = hash(x, y);
        const glow = pointer.glow(x, y, 9);
        const isChanging = grown < 1 || glow > 0.3 || hash(x + flicker, y) < 0.02;
        const glyph = pathGlyph(x, y, isChanging ? beat : undefined);

        const brightRows = fullRows * (0.22 + 0.8 * light) + 2 * hash(x >> 2, this.index);
        const isBright = row < brightRows && luck < 0.75 - row * 0.09 * (1 - light);
        if (isAmber) letters.letter(x, y, INK, isBright ? 1 : 0.55 + glow * 0.45, glyph);
        else if (isBright) letters.block(x, y, GREEN, 1, glyph);
        else letters.letter(x, y, GREEN, Math.min(1, 0.3 + luck * 0.35 + glow * 0.6), glyph);
      }
    }
  }
}
