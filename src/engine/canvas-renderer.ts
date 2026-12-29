import { GLYPHS, PALETTE } from './glyphs';
import {
  drawGlyphSheet,
  GLYPH_BYTES,
  OUTLINED,
  outlineWidth,
  PARTS_OF_CELL,
  type Renderer,
} from './renderer';

export const canvasRenderer: Renderer<HTMLCanvasElement> = {
  generation: 0,
  createSheet: (grid) => drawGlyphSheet(grid, PALETTE),
  draw(target, grid, sheet, glyphs, count) {
    const width = sheet.width / GLYPHS.length;
    const height = sheet.height / PALETTE.length;
    const line = outlineWidth(grid);
    target.clearRect(0, 0, grid.width, grid.height);
    target.lineWidth = line;
    for (let at = 0; at < count * GLYPH_BYTES; at += GLYPH_BYTES) {
      const x = (glyphs[at] + (glyphs[at + 1] << 8)) / PARTS_OF_CELL;
      const y = (glyphs[at + 2] + (glyphs[at + 3] << 8)) / PARTS_OF_CELL;
      const [glyph, color, alpha, onBlock] = glyphs.subarray(at + 4, at + 8);
      const left = Math.round(x * grid.cellWidth);
      const top = Math.round(y * grid.cellHeight);
      target.globalAlpha = alpha / 255;
      const right = Math.round((x + 1) * grid.cellWidth);
      const bottom = Math.round((y + 1) * grid.cellHeight);
      const isBlock = onBlock > 0 && onBlock !== OUTLINED;
      if (onBlock === OUTLINED) {
        target.strokeStyle = PALETTE[color];
        target.strokeRect(
          left + line / 2,
          top + line / 2,
          right - left - line,
          bottom - top - line,
        );
      } else if (isBlock) {
        target.fillStyle = PALETTE[color];
        target.fillRect(left, top, right - left, bottom - top);
        target.globalAlpha = 1;
      }
      const row = isBlock ? onBlock - 1 : color;
      target.drawImage(sheet, glyph * width, row * height, width, height, left, top, width, height);
    }
  },
};
