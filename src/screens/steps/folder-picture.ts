import { FOLDER_FRAMES, FOLDER_ROWS } from '../../art/folder';
import { type Item, ITEMS, needsLook } from '../../data/items';
import { reducedMotion } from '../../engine/css';
import { AMBER, GREEN, INK } from '../../engine/glyphs';
import { clamp, easeOut, hash, progress } from '../../engine/math';
import type { Deck } from './deck';
import { StepPicture } from './step-picture';

const OPENS_AT = 300;
const OPEN_MS = 1100;
const FIRST_ITEM_AT = 1500;
const ITEM_MS = 2600;
const LEAVES_AT = 2050;
/** Between these an item is up and can be read. */
const [STILL_FROM, STILL_TO] = [550, 1850];
/** Rows from the top of the picture to the mouth of the folder. */
const MOUTH = 6.8;

/** Step 2: things rise from a folder, get a name one can understand, and go left or right. */
export class FolderPicture extends StepPicture {
  private readonly slot: HTMLElement;
  private readonly label: HTMLElement;
  private left = 0;
  private top = 0;
  private labelSize = 15;
  private skipped = 0;

  constructor(deck: Deck, index: number) {
    super(deck, index, INK, GREEN);
    this.slot = this.card.querySelector<HTMLElement>('.slot')!;
    this.label = this.slot.querySelector<HTMLElement>('.slot-label')!;
  }

  private get itemTime(): number {
    return Math.max(0, this.now - FIRST_ITEM_AT) + this.skipped;
  }

  protected place(textRows: number): void {
    const { cols, cell, rowHeight } = this.letters;
    this.left = Math.round(cols / 2 - 38);
    this.top = Math.max(textRows + 5, this.rows - 40);
    this.labelSize = clamp(cell * 2.8, 11, 17);
    this.slot.style.fontSize = `${this.labelSize}px`;
    this.slot.style.height = `${(this.top + MOUTH) * rowHeight}px`;
  }

  /** Sends the item off, so that the next one comes. */
  protected handleClick(): void {
    const t = this.itemTime % ITEM_MS;
    if (reducedMotion.matches) this.skipped += ITEM_MS;
    else if (t > 500 && t < LEAVES_AT) this.skipped += LEAVES_AT - t;
  }

  protected advance(): boolean {
    const t = this.itemTime % ITEM_MS;
    return t < STILL_FROM || t > STILL_TO;
  }

  protected paint(): void {
    const { now, label } = this;
    const t = this.itemTime % ITEM_MS;
    const item = ITEMS[Math.floor(this.itemTime / ITEM_MS) % ITEMS.length];
    const opened =
      now < FIRST_ITEM_AT
        ? easeOut(progress(now, OPENS_AT, OPEN_MS))
        : 1 - 0.3 * Math.sin(Math.PI * progress(t, 1900, 700));
    label.hidden = now <= FIRST_ITEM_AT;
    if (!label.hidden) this.moveLabel(item, t);
    this.paintFolder(opened);
  }

  private moveLabel(item: Item, t: number): void {
    const { label, slot, labelSize } = this;
    const isAmber = needsLook(item);
    const risen = easeOut(progress(t, 0, 500));
    const renamed = progress(t, 800, 400);
    const gone = progress(t, LEAVES_AT, 500) ** 2;
    label.textContent = this.scramble(item.folder, item.name, renamed);
    label.classList.toggle('is-renamed', renamed > 0.5);
    label.classList.toggle('is-amber', renamed > 0.5 && isAmber);

    const width = (label.textContent.length + 3) * labelSize * 0.6;
    const cardWidth = this.card.clientWidth;
    const x = cardWidth / 2 - width / 2 + (isAmber ? 1 : -1) * gone * cardWidth;
    const mouth = slot.clientHeight;
    const highest = Math.max(this.textBottom + 6, mouth - 6.8 * labelSize);
    label.style.transform = `translate(${x}px, ${mouth - risen * (mouth - highest)}px)`;
  }

  /** Turns one name into the other, letter by letter. */
  private scramble(from: string, to: string, done: number): string {
    if (done === 0) return from;
    const beat = Math.floor(this.now / 120);
    const length = Math.round(from.length + (to.length - from.length) * easeOut(done));
    return Array.from({ length }, (_, i) => {
      if (done >= (i + 1) / to.length) return to[i] ?? ' ';
      return from[Math.floor(hash(i + beat, length) * from.length)];
    }).join('');
  }

  private paintFolder(opened: number): void {
    const { letters } = this;
    for (const cell of FOLDER_FRAMES[Math.round(opened * (FOLDER_FRAMES.length - 1))]) {
      const x = cell.x + this.left;
      const y = cell.y + this.top;
      const age = this.ageOf(cell, FOLDER_ROWS);
      if (x < 0 || x >= letters.cols || y >= this.rows || age < 0) continue;
      const glow = this.pointer.glow(x, y, 10);
      const level = Math.min(9, cell.level + glow * 5);
      const glyph = this.glyphAt(cell, x, y, age, glow);
      if (cell.isAmber) this.drawCell(x, y, level, glyph, AMBER, INK);
      else this.drawCell(x, y, level, glyph);
    }
  }
}
