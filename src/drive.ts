// The hard drive on the landing page. Light goes round on its disk, letters light up around the pointer, and a click gives it a push.
import { AMBER, GREEN, hash, letters as make, PALE } from './letters';
import { pointer } from './pointer';
import type { Picture } from './stage';
import cells from './drive.txt?raw';

const ROWS = cells.trimEnd().split('\n'), COLS = ROWS[0].length;
// The middle of the disk, and how flat it looks from here.
const MIDDLE = [35.17, 15.63], FLAT = 2.01;
// What never changes about each letter, worked out once.
const CELLS = ROWS.flatMap((row, y) => [...row].flatMap((kind, x) => kind === '0' ? [] : [{
  x, y, luck: hash(x, y), disk: kind === 'P',
  color: kind === 'W' ? PALE : kind >= 'a' ? AMBER : GREEN,
  level: kind === 'W' ? 9 : kind >= 'a' ? kind.charCodeAt(0) - 96 : +kind,
  // From the bottom up, each letter a little late or early.
  born: (1 - y / ROWS.length) * 700 + hash(x, y) * 350,
  turn: 2 * Math.atan2((y - MIDDLE[1]) * FLAT, x - MIDDLE[0]),
}]));

export function drive(canvas: HTMLCanvasElement): Picture {
  const letters = make(canvas, COLS, 12.9 / 9.2);
  const mouse = pointer(letters);
  let light = 0, push = 0, rows = ROWS.length;
  canvas.addEventListener('click', () => { push = Math.min(1.5, push + 1); });

  function paint(ms: number): void {
    const beat = Math.floor(ms / 120), slow = Math.floor(ms / 900) * 17, fast = Math.min(1, push), at = mouse.at;
    letters.clear();
    for (const { x, y, luck, disk, color, level: own, born, turn } of CELLS) {
      if (y >= rows || ms < born) continue;
      const settling = ms < born + 420;
      let level = own;
      if (settling) level = 2 + Math.floor(hash(x * 3 + beat, y) * 7);
      else if (disk) level = 8.45 - fast * 1.6 + (0.75 + fast * 2) * Math.cos(turn - light) + (luck - 0.5) * 0.4;
      const near = at ? Math.max(0, 1 - Math.hypot(x - at[0], (y - at[1]) * letters.ratio) / 9) : 0;
      level = Math.min(9, level + near * 5);
      const changing = settling || near > 0.3 || (disk && fast > 0.15) || hash(x + slow, y) < 0.02;
      const solid = level >= 7.5, alpha = solid ? (level >= 8.5 ? 1 : 0.8) : 0.2 + level * 0.11;
      letters.put(x, y, color, alpha, solid, changing ? beat : undefined);
    }
    letters.done();
  }

  return {
    canvas,
    fit() {
      letters.fit();
      // On a wide window the canvas is shorter, so that the button has room.
      rows = Math.min(ROWS.length, Math.round(canvas.clientHeight / letters.cell / letters.ratio));
    },
    draw(ms, past) {
      light += (past / 700) * (1 + push * 11);
      push = push < 0.01 ? 0 : push * Math.exp(-past / 1100);
      paint(ms);
      return push > 0 || mouse.at !== null || ms < 1600;
    },
    still() { push = 0; paint(1e6); },
  };
}
