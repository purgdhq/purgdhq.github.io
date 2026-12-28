import { colorOf, formatSize, type Item } from '../../data/items';
import { glyphOf, pathGlyph } from '../../engine/glyphs';
import type { Letters } from '../../engine/letters';
import { easeOut, progress } from '../../engine/math';

export const LABEL_ROWS = 3;
const PADDING = 2;
const OPEN_MS = 400;
const RENAME_AT = 600;
const RENAME_MS = 450;
/** After the ring has passed, the folder name shows this long. */
const FORGET_MS = 3400;

/** A block on the wall that opens with the name of a folder and turns into the name purgd gives it. */
export class Label {
  x = 0;
  y = 0;
  private readonly plain: string;
  private readonly folder: string;
  private readonly color: number;
  private forgottenAt = -FORGET_MS;

  constructor(
    item: Item,
    private readonly opensAt: number,
  ) {
    this.plain = `${item.name}  ${formatSize(item)}`;
    this.folder = item.folder;
    this.color = colorOf(item);
  }

  /** The widest it gets, without the space around it. */
  get width(): number {
    return Math.max(this.plain.length, this.folder.length) + 2 * PADDING;
  }

  isForgotten(ms: number): boolean {
    return ms - this.forgottenAt < FORGET_MS;
  }

  remember(): void {
    this.forgottenAt = -FORGET_MS;
  }

  /** Shows the name of the folder again for a while. */
  forget(ms: number): void {
    if (this.renamed(ms) === 1 && !this.isForgotten(ms)) this.forgottenAt = ms;
  }

  draw(
    letters: Letters,
    ms: number,
    beat: number,
    markTaken: (x: number, y: number) => void,
  ): void {
    const { plain, folder, color } = this;
    const opened = easeOut(progress(ms, this.opensAt, OPEN_MS));
    if (!opened) return;
    const renamed = this.isForgotten(ms) ? this.relearned(ms) : this.renamed(ms);
    const folderWidth = folder.length + 2 * PADDING;
    const plainWidth = plain.length + 2 * PADDING;
    const width = Math.round(
      renamed ? folderWidth + (plainWidth - folderWidth) * easeOut(renamed) : folderWidth * opened,
    );
    const text = renamed ? plain : folder;

    for (let row = 0; row < LABEL_ROWS; row++) {
      const y = this.y + row;
      for (let column = -1; column <= width; column++) {
        const x = this.x + column;
        markTaken(x, y);
        if (column < 0 || column === width) continue;
        const i = column - PADDING;
        const hasText = row === 1 && i >= 0 && i < width - PADDING - 1;
        const isScrambled = renamed > 0 && renamed < 1 && renamed < (i + 1) / plain.length;
        const glyph =
          hasText && isScrambled && i < plain.length
            ? pathGlyph(x, y, beat)
            : glyphOf((hasText && text[i]) || ' ');
        letters.block(x, y, color, 1, glyph);
      }
    }
  }

  private renamed(ms: number): number {
    return progress(ms, this.opensAt + RENAME_AT, RENAME_MS);
  }

  private relearned(ms: number): number {
    const since = ms - this.forgottenAt;
    return since < 500 ? 1 - since / 500 : progress(since, 2500, 500);
  }
}
