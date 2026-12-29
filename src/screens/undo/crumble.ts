import type { Cell } from '../../art/cells';
import type { Painter } from '../../art/painter';
import { TRASH_FRAMES, TRASH_ROWS } from '../../art/trash';
import { GREEN, INK } from '../../engine/glyphs';
import { progress } from '../../engine/math';

/** How high a letter rises before it is gone, in cells. */
const RISE = 18;
const SWAY = 3;

const keyOf = (x: number, y: number) => `${x},${y}`;
const BASKET = new Set(TRASH_FRAMES[0].map(({ x, y }) => keyOf(x, y)));

/** Draws the sheets in the Trash as they crumble from the top down. Their letters rise behind the basket and fade. */
export function drawCrumbling(
  painter: Painter,
  sheets: Cell[],
  top: number,
  emptied: number,
): void {
  for (const cell of sheets) {
    if (!cell.isAmber) continue;
    const gone = progress(emptied, (cell.y / TRASH_ROWS) * 0.6 + cell.luck * 0.25, 0.4);
    if (gone === 1) continue;
    const x = cell.x + Math.round(Math.sin(gone * 4 + cell.luck * 6) * SWAY * gone);
    const y = cell.y - Math.round(gone * gone * RISE * (0.5 + cell.luck / 2));
    if (gone > 0 && BASKET.has(keyOf(x, y))) continue;
    const glyph = painter.glyphAt(cell, x, y + top, Infinity, gone);
    painter.drawCell(x, y + top, cell.level * (1 - gone ** 3), glyph, GREEN, INK);
  }
}
