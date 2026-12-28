import { ITEMS } from '../../data/items';
import { cssLength } from '../../engine/css';
import { GREEN, pathGlyph } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { clamp, hash, progress } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import { Label, LABEL_ROWS } from './label';
import { Scatter } from './scatter';

/** Where each label goes on a wide wall, as shares of its width and height. */
const WIDE_PLACES = [
  [9, 4],
  [83, 7],
  [25, 14],
  [72, 18],
  [15, 24],
].map(([x, y]) => ({ x: x / 136, y: y / 33 }));

const THIN_OUT_AT = 1300;
const THIN_OUT_MS = 800;
const FIRST_LABEL_AT = 1700;
const NEXT_LABEL_MS = 350;
const DONE_AT = FIRST_LABEL_AT + ITEMS.length * NEXT_LABEL_MS + 1100;

const RING_SPEED = 0.085;
const RING_WIDTH = 6.6;
const RING_REACH = 160;

interface Ring {
  x: number;
  y: number;
  startedAt: number;
}

/** A wall of folder names that thins out until five labels are left. A click sends a ring over it. */
export class Wall implements Picture {
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly labels = ITEMS.map(
    (item, i) => new Label(item, FIRST_LABEL_AT + i * NEXT_LABEL_MS),
  );
  private readonly scatter = new Scatter(this.labels.length);
  private ring: Ring | null = null;
  private now = 0;
  private rows = 1;
  private isTall = false;
  private taken = new Uint8Array();

  constructor(readonly canvas: HTMLCanvasElement) {
    this.letters = new Letters(canvas, 1, 1.61);
    this.pointer = new Pointer(this.letters);
    canvas.addEventListener('click', () => {
      const { at } = this.pointer;
      if (at) this.ring = { x: at[0], y: at[1], startedAt: this.now };
    });
  }

  fit(): void {
    const { canvas, letters, labels } = this;
    const { clientWidth: width, clientHeight: height } = canvas;
    letters.cols = Math.max(1, Math.round(width / cssLength(canvas, '--cell')));
    letters.fontSize = clamp((12.5 * letters.cols) / width, 1.18, 1.4);
    letters.fit();
    this.rows = Math.ceil(height / letters.rowHeight);
    this.taken = new Uint8Array(this.rows * letters.cols);
    this.isTall = height > width * 0.8;

    const seenHeight = height - cssLength(canvas, '--browser-bars');
    const seenRows = Math.floor(seenHeight / letters.rowHeight);
    if (this.isTall) this.scatter.place(labels, letters.cols, seenRows);
    else {
      labels.forEach((label, i) => {
        const { x, y } = WIDE_PLACES[i];
        label.x = clamp(Math.round(x * letters.cols), 1, letters.cols - label.width - 1);
        label.y = Math.round(y * seenRows);
      });
    }
  }

  draw(ms: number): boolean {
    this.now = ms;
    this.paint(ms);
    if (this.ring && ms - this.ring.startedAt > RING_REACH / RING_SPEED) this.ring = null;
    const isBusy = this.ring !== null || this.pointer.at !== null;
    return ms < DONE_AT || isBusy || this.labels.some((label) => label.isForgotten(ms));
  }

  drawStill(): void {
    this.ring = null;
    for (const label of this.labels) label.remember();
    this.paint(1e6);
  }

  /** How strong the ring is at a letter, 0 to 1. */
  private ringAt(ms: number, x: number, y: number): number {
    if (!this.ring) return 0;
    const reach = (ms - this.ring.startedAt) * RING_SPEED;
    const distance = Math.hypot(x - this.ring.x, (y - this.ring.y) * this.letters.ratio);
    return (
      Math.max(0, 1 - Math.abs(distance - reach) / RING_WIDTH) * Math.max(0, 1 - reach / RING_REACH)
    );
  }

  private paint(ms: number): void {
    const { letters, taken } = this;
    const beat = Math.floor(ms / 120);
    letters.clear();
    taken.fill(0);
    const markTaken = (x: number, y: number) => {
      if (y < this.rows) taken[y * letters.cols + x] = 1;
    };
    for (const label of this.labels) {
      if (this.ringAt(ms, label.x + 8, label.y + LABEL_ROWS / 2) > 0.3) label.forget(ms);
      label.draw(letters, ms, beat, markTaken);
    }
    this.paintNames(ms, beat);
    letters.show();
  }

  private paintNames(ms: number, beat: number): void {
    const { letters, pointer, isTall } = this;
    const flicker = Math.floor(ms / 900) * 17;
    const thinned = progress(ms, THIN_OUT_AT, THIN_OUT_MS);
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < letters.cols; x++) {
        const word = hash(Math.floor((x + y * 3) / 7), y + 90);
        const isGap = word > 0.86 || ms < 100 + word * 900;
        if (isGap || this.taken[y * letters.cols + x]) continue;

        const luck = hash(x, y);
        const ring = this.ringAt(ms, x, y);
        const light = Math.max(ring * 0.67, pointer.glow(x, y, 10.4)) * (isTall ? 0.8 : 1);
        const isChanging =
          ms < THIN_OUT_AT + luck * THIN_OUT_MS || light > 0.3 || hash(x + flicker, y) < 0.015;
        const glyph = pathGlyph(x, y, isChanging ? beat : undefined);
        if ((luck < 0.42 && luck > thinned * 0.42) || ring > 0.35 + luck * 0.5) {
          letters.block(x, y, GREEN, ring && isTall ? 0.46 : 0.57, glyph);
        } else {
          const rest = word < 0.16 ? 0.55 : 0.17;
          const alpha = 0.41 + (rest - 0.41) * thinned + light * 0.7;
          letters.letter(x, y, GREEN, Math.min(1, alpha), glyph);
        }
      }
    }
  }
}
