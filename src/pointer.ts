import type { Letters } from './letters';

/** Where the pointer is on a picture, in letters. On a touch screen the light of a tap goes out by itself. */
export function pointer(letters: Letters, canvas = letters.canvas): { at: [number, number] | null } {
  const screen = canvas.closest<HTMLElement>('.screen')!;
  let at: [number, number] | null = null, touched = 0;
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    at = [(e.clientX - r.left) / letters.cell, (e.clientY - r.top) / letters.cell / letters.ratio];
    touched = e.pointerType === 'mouse' ? 0 : performance.now();
  };
  screen.addEventListener('pointermove', move);
  screen.addEventListener('pointerdown', move);
  screen.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') at = null; });
  return { get at() { return touched && performance.now() - touched > 2500 ? null : at; } };
}
