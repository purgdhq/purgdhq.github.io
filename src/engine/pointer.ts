import type { Letters } from './letters';

/** How long a tap keeps glowing. A mouse glows until it leaves. */
const TAP_GLOW = 2500;

/** Where the pointer is on a picture, counted in letters. */
export class Pointer {
  private position: [x: number, y: number] | null = null;
  private tappedAt = 0;

  constructor(private readonly letters: Letters) {
    const screen = letters.canvas.closest<HTMLElement>('.screen')!;
    const move = (event: PointerEvent) => this.move(event);
    screen.addEventListener('pointermove', move);
    screen.addEventListener('pointerdown', move);
    screen.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') this.position = null;
    });
  }

  get at(): [x: number, y: number] | null {
    const faded = this.tappedAt && performance.now() - this.tappedAt > TAP_GLOW;
    return faded ? null : this.position;
  }

  /** 1 at the pointer, fading to 0 at `radius` letters from it. */
  glow(x: number, y: number, radius: number): number {
    const { at } = this;
    if (!at) return 0;
    return Math.max(0, 1 - Math.hypot(x - at[0], (y - at[1]) * this.letters.ratio) / radius);
  }

  private move(event: PointerEvent): void {
    const { canvas, cols, ratio } = this.letters;
    const box = canvas.getBoundingClientRect();
    const cell = box.width / cols;
    this.position = [(event.clientX - box.left) / cell, (event.clientY - box.top) / (cell * ratio)];
    this.tappedAt = event.pointerType === 'mouse' ? 0 : performance.now();
  }
}
