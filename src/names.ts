// A wall of odd folder names thins out, and five of them get a plain name. A click sends out a ring: where it passes,
// a plain name shows its odd one again for a moment.
import { AMBER, GREEN, hash, letters as make } from './letters';
import { pointer } from './pointer';
import type { Picture } from './stage';

// As purgd itself shows them. Then the place of each label on a wide wall of 136 by 33 letters. On a tall one they are scattered.
export const ITEMS = [
  { plain: 'Telegram media  2.3 GB', odd: '~/.var/app/…/temp_data', color: GREEN, wide: [9, 4] },
  { plain: 'npm cache  1.1 GB', odd: '~/.npm/_cacache', color: GREEN, wide: [83, 7] },
  { plain: 'Cargo packages  930 MB', odd: '~/.cargo/registry', color: GREEN, wide: [25, 14] },
  { plain: 'Rust build output  743 MB', odd: '~/dev/old-app/target', color: AMBER, wide: [72, 18] },
  { plain: 'Firefox cache  422 MB', odd: '~/.cache/mozilla', color: GREEN, wide: [15, 24] },
];
const THIN = 1300, NAMED = 1700, EACH = 350, DONE = NAMED + ITEMS.length * EACH + 1100, BACK = 3400;
/** Numbers in another order on every visit. */
const shuffled = (n: number) => Array.from({ length: n }, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
const part = (ms: number, from: number, long: number) => Math.max(0, Math.min(1, (ms - from) / long));
const ease = (t: number) => 1 - (1 - t) ** 3;

export function names(canvas: HTMLCanvasElement): Picture {
  const letters = make(canvas, 1, 1.61), mouse = pointer(letters), flips = ITEMS.map(() => -BACK);
  // Which label comes first on a tall wall, how far each is to the right, and how the free rows are shared out.
  const order = shuffled(ITEMS.length), right = shuffled(ITEMS.length).map((i) => (i + Math.random() * 0.8) / ITEMS.length), room = [...ITEMS, 0].map(() => 0.15 + Math.random());
  let tall = false, rows = 1, places: number[][] = [], taken = new Uint8Array(), now = 0;
  let ring: { at: [number, number]; ms: number } | null = null;
  canvas.addEventListener('click', () => { if (mouse.at) ring = { at: mouse.at, ms: now }; });

  /** How strongly the ring is at a letter, 0 to 1. */
  function wave(ms: number, x: number, y: number): number {
    if (!ring) return 0;
    const far = (ms - ring.ms) * 0.085;
    return Math.max(0, 1 - Math.abs(Math.hypot(x - ring.at[0], (y - ring.at[1]) * letters.ratio) - far) / 6.6) * Math.max(0, 1 - far / 160);
  }

  function label(i: number, ms: number, beat: number): void {
    const { plain, odd, color } = ITEMS[i], [x, y] = places[i], from = NAMED + i * EACH, open = ease(part(ms, from, 400));
    if (!open) return;
    let turn = part(ms, from + 600, 450);
    if (turn === 1 && wave(ms, x + 8, y + 1.5) > 0.3 && ms - flips[i] >= BACK) flips[i] = ms;
    const since = ms - flips[i];
    if (since < BACK) turn = since < 500 ? 1 - since / 500 : part(since, 2500, 500);
    const was = odd.length + 4, long = Math.round(turn ? was + (plain.length + 4 - was) * ease(turn) : was * open);
    for (let r = 0; r < 3; r++) for (let k = -1; k <= long; k++) {
      const at = (y + r) * letters.cols + x + k;
      if (y + r >= rows) continue;
      taken[at] = 1;
      if (k < 0 || k === long) continue;
      const n = k - 2, inside = r === 1 && n >= 0 && n < long - 3;
      if (inside && turn && turn < 1 && n < plain.length && turn < (n + 1) / plain.length) letters.put(x + k, y + r, color, 1, true, beat);
      else letters.write(x + k, y + r, color, 1, true, inside ? (turn ? plain : odd)[n] ?? ' ' : ' ');
    }
  }

  function paint(ms: number): void {
    const beat = Math.floor(ms / 120), slow = Math.floor(ms / 900) * 17, thin = part(ms, THIN, 800), at = mouse.at;
    now = ms;
    letters.clear();
    taken.fill(0);
    ITEMS.forEach((_, i) => label(i, ms, beat));
    for (let y = 0; y < rows; y++) for (let x = 0; x < letters.cols; x++) {
      // Letters stay or go as whole words.
      const word = hash(Math.floor((x + y * 3) / 7), y + 90);
      if (word > 0.86 || ms < 100 + word * 900 || taken[y * letters.cols + x]) continue;
      const luck = hash(x, y), hit = wave(ms, x, y);
      // On a phone the light of a tap fills much of the wall, so it is softer there.
      const close = Math.max(hit * 0.67, at ? 1 - Math.hypot(x - at[0], (y - at[1]) * letters.ratio) / 10.4 : 0) * (tall ? 0.8 : 1);
      const solid = (luck < 0.42 && luck > thin * 0.42) || hit > 0.35 + luck * 0.5;
      const changing = ms < THIN + luck * 800 || close > 0.3 || hash(x + slow, y) < 0.015;
      const rest = word < 0.16 ? 0.55 : 0.17;
      letters.put(x, y, GREEN, solid ? (hit && tall ? 0.46 : 0.57) : Math.min(1, 0.41 + (rest - 0.41) * thin + close * 0.7), solid, changing ? beat : undefined);
    }
    letters.done();
  }

  return {
    canvas,
    fit() {
      // The style sheet says how wide a letter is, as the font size.
      letters.cols = Math.max(1, Math.round(canvas.clientWidth / parseFloat(getComputedStyle(canvas).fontSize)));
      // Small cells get letters that fill them more, so the labels stay readable without growing.
      letters.size = Math.max(1.18, Math.min(1.4, 12.5 * letters.cols / canvas.clientWidth));
      letters.fit();
      rows = Math.ceil(canvas.clientHeight / letters.cell / letters.ratio);
      taken = new Uint8Array(rows * letters.cols);
      tall = canvas.clientHeight > canvas.clientWidth * 0.8;
      // Labels stay above what the bars of a phone browser can cover.
      const seen = Math.floor((canvas.clientHeight - (parseFloat(getComputedStyle(canvas).scrollMarginBottom) || 0)) / letters.cell / letters.ratio);
      const free = Math.max(0, seen - 4 * ITEMS.length - 1), share = free / room.reduce((a, b) => a + b);
      let top = 1;
      places = [];
      for (const [k, i] of order.entries()) {
        const { plain, odd, wide } = ITEMS[i], most = letters.cols - Math.max(plain.length, odd.length) - 5;
        top += room[k] * share;
        places[i] = tall ? [1 + Math.round(right[k] * (most - 1)), Math.round(top)] : [Math.max(1, Math.min(most, Math.round(wide[0] / 136 * letters.cols))), Math.round(wide[1] / 33 * seen)];
        top += 4;
      }
    },
    draw(ms) {
      paint(ms);
      if (ring && ms - ring.ms > 160 / 0.085) ring = null;
      return ms < DONE || ring !== null || mouse.at !== null || flips.some((at) => ms - at < BACK);
    },
    still() { ring = null; flips.fill(-BACK); paint(1e6); },
  };
}
