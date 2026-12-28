// The three steps. A disk on which things are found, a folder they rise from to be explained, and a disk that is wiped clean.
// On a phone the cards lie on each other, and scrolling lifts them off.
import { AMBER, GREEN, hash, INK, letters as make, PALE } from './letters';
import { ITEMS } from './names';
import { pointer } from './pointer';
import type { Picture } from './stage';
import drive from './drive.txt?raw';
import folder from './folder.txt?raw';

const DISK = drive.trimEnd().split('\n'), FOLDER = folder.trimEnd().split('\n\n').map((frame) => frame.split('\n'));
// The middle of the disk, how flat it looks from here, and where its arm is, in degrees.
const MIDDLE = [35.17, 15.63], FLAT = 2.01, ARM = 48, DEG = Math.PI / 180;
const PLATE = DISK.flatMap((row, y) => [...row].flatMap((kind, x) => {
  const dx = x - MIDDLE[0], dy = (y - MIDDLE[1]) * FLAT;
  return kind === '0' ? [] : [{ x, y, kind, luck: hash(x, y), far: Math.hypot(dx, dy), way: Math.atan2(dy, dx) / DEG }];
}));
// What lies on the disk: the angle, how far from the middle and how big. The eighth one is amber: only you can decide about it.
const SPOTS = [[22, 14, 2.4], [40, 21, 3.1], [68, 13, 1.9], [84, 20, 3.4], [112, 16, 2.6], [130, 22, 2], [156, 14, 2.9], [176, 20, 4.4], [206, 13, 2.1],
  [222, 21, 3.3], [246, 16, 2.4], [266, 21.5, 2.7], [288, 14, 3], [310, 20, 3.5], [334, 15, 2.2]]
  .map(([way, far, size], i) => ({ x: far * Math.cos(way * DEG), y: far * Math.sin(way * DEG), size: size * 1.25, amber: i === 7, i }));
const SCAN = 0, EXPLAIN = 1, SPIN = 9000, STAY = 2600;
const part = (ms: number, from: number, long: number) => Math.max(0, Math.min(1, (ms - from) / long));
const ease = (t: number) => 1 - (1 - t) ** 3;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function steps(screen: HTMLElement): Picture {
  const inner = screen.querySelector<HTMLElement>('.inner')!, stop = screen.querySelectorAll<HTMLElement>('.stop')[1], marks = screen.querySelectorAll<HTMLElement>('.mark i');
  const slot = screen.querySelector<HTMLElement>('.slot')!, item = slot.querySelector('span')!;
  // One drawing for all three, copied into the cards: phones allow only a few canvases with WebGL.
  const letters = make(document.createElement('canvas'), 81, 1.4);
  const cards = [...screen.querySelectorAll<HTMLElement>('.step')].map((el) => {
    const canvas = el.querySelector('canvas')!;
    return { el, canvas, c: canvas.getContext('2d')!, mouse: pointer(letters, canvas), began: -1, turned: 0, push: 0, touched: SPOTS.map(() => -1) };
  });
  let deck = false, at = 0, fresh = true, now = 0, rows = 1, diskAt = [0, 0], folderAt = [0, 0], high = 0, text = 15, skipped = 0;

  cards.forEach((card, n) => card.el.addEventListener('click', () => {
    if (n === EXPLAIN) {
      // Sends the item off, so that the next one comes.
      const t = (now - card.began - 1500 + skipped) % STAY;
      if (calm.matches) skipped += STAY; else if (t > 500 && t < 2050) skipped += 2050 - t;
    } else {
      card.push = 1;
      for (const { i } of SPOTS) card.touched[i] = now + 5000 + hash(i, 5) * 900;
    }
    if (calm.matches) still();
  }));

  /** Where the cards of the deck are: 0 for the first one, 2 for the last. */
  function slide(): void {
    const step = stop.offsetTop;
    deck = step > 0;
    let from = Math.max(0, inner.offsetHeight - innerHeight);
    for (let el = screen.previousElementSibling as HTMLElement | null; el; el = el.previousElementSibling as HTMLElement | null) from += el.offsetHeight;
    const far = deck ? Math.max(0, Math.min(2, (scrollY - from) / step)) : 0;
    at = calm.matches ? Math.round(far) : far;
    cards.forEach(({ el }, n) => {
      const d = n - at;
      el.style.transform = !deck ? '' : d < 0 ? `translate3d(0,${d * innerHeight}px,0) rotate(${d * 5}deg) scale(${1 + d * 0.05})` : `translate3d(0,${d * 15}px,0) scale(${1 - d * 0.055})`;
      el.style.setProperty('--shade', String(deck ? Math.max(0, Math.min(1, d)) * 0.45 : 0));
      el.style.visibility = deck && d <= -0.999 ? 'hidden' : '';
      marks[n].style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - d))})`;
    });
  }
  addEventListener('scroll', slide, { passive: true });

  /** One letter in the ink of its card. From level 7.5 up it is a filled block, with a letter in the colour of the paper. */
  function sign(x: number, y: number, level: number, ink: number, paper: number, near: number, beat?: number): void {
    level = Math.min(9, level + near * 5);
    if (level < 7.5) return letters.put(x, y, ink, 0.16 + level * 0.1, false, beat);
    letters.write(x, y, ink, Math.min(1, 0.72 + (level - 7.5) * 0.2), true, ' ');
    letters.put(x, y, paper, 1, false, beat);
  }

  function disk(n: number, ms: number, beat: number, all: boolean): void {
    const card = cards[n], scan = n === SCAN, ink = scan ? GREEN : INK, paper = scan ? INK : PALE, [left, top] = diskAt, hand = card.mouse.at, slow = Math.floor(ms / 900) * 17;
    const turn = ms * 360 / SPIN + card.turned, limit = card.canvas.clientHeight / letters.cell / letters.ratio;
    // What the pointer touches is found on the first disk and wiped off the last one. It lasts a while.
    if (hand) {
      const dx = hand[0] - left - MIDDLE[0], dy = (hand[1] - top - MIDDLE[1]) * FLAT, far = Math.hypot(dx, dy), way = Math.atan2(dy, dx) - turn * DEG;
      for (const spot of SPOTS) if (Math.hypot(far * Math.cos(way) - spot.x, far * Math.sin(way) - spot.y) < spot.size + 2.5) card.touched[spot.i] = now + 5000;
    }
    // After a click they go one by one: each waits for its own moment in the first second.
    const done = (i: number) => all || (card.touched[i] > now && card.touched[i] - now <= 5000);
    for (const { x: cx, y: cy, kind, luck, far, way } of PLATE) {
      const x = cx + left, y = cy + top, born = (1 - cy / DISK.length) * 500 + luck * 300;
      if (x < 0 || x >= letters.cols || y >= limit || ms < born) continue;
      const near = hand ? Math.max(0, 1 - Math.hypot(x - hand[0], (y - hand[1]) * letters.ratio) / 10) : 0;
      const changing = ms < born + 400 || near > 0.4 || hash(cx + slow, cy) < 0.02 ? beat : undefined;
      if (kind === 'W') { sign(x, y, 9, scan ? PALE : INK, paper, 0); continue; }
      if (kind !== 'P') { sign(x, y, kind >= 'a' ? 2 : Math.min(6, +kind), ink, paper, near, changing); continue; }
      const own = (((way - turn) % 360) + 360) % 360, lx = far * Math.cos(own * DEG), ly = far * Math.sin(own * DEG);
      const spot = SPOTS.find((s) => {
        const dx = lx - s.x, dy = ly - s.y, r = Math.hypot(dx, dy);
        return r < s.size * 1.1 && r < s.size * (0.85 + 0.25 * Math.sin(3 * Math.atan2(dy, dx) + s.i));
      });
      // How often this place has passed the arm: found, and the next time round forgotten again.
      const past = ((own + turn - ARM) / 360 + 40) % 2, since = (past % 1) * 360, shine = 0.5 + 0.5 * Math.cos(2 * own * DEG);
      let bare: number;
      if (spot && scan) {
        if (past < 1 || done(spot.i)) { sign(x, y, 9, since < 14 && !all ? PALE : spot.amber ? AMBER : GREEN, INK, 0, changing); continue; }
        bare = 0.1;
      } else if (spot && (spot.amber || (past >= 1 && !done(spot.i)))) {
        const back = spot.amber ? 1 : Math.min(1, (past - 1) / 0.3);
        if (back > 0.35) { sign(x, y, back < 1 ? 7.5 : 8.9, spot.amber ? AMBER : INK, spot.amber ? INK : PALE, 0, changing); continue; }
        bare = 0.6;
      } else bare = scan ? 0.24 + shine * 0.16 : Math.min(1, 0.5 + shine * 0.22 + (since < 90 ? (1 - since / 90) * 0.4 : 0)); // brighter right behind the arm
      letters.write(x, y, GREEN, bare, true, ' ');
      letters.put(x, y, ink, scan ? 0.4 : 0.45, false, changing);
    }
  }

  /** Things rise out of the folder with their odd name, get their plain one, and go left or right. */
  function sort(ms: number, beat: number, all: boolean): void {
    const card = cards[EXPLAIN], [left, top] = folderAt, hand = card.mouse.at, slow = Math.floor(ms / 900) * 17, wide = card.el.clientWidth;
    const go = Math.max(0, ms - 1500) + skipped, i = Math.floor((all ? skipped : go) / STAY) % ITEMS.length, t = all ? 1500 : go % STAY;
    const { plain, odd, color } = ITEMS[i], name = plain.split('  ')[0], amber = color === AMBER;
    const open = ms < 1500 ? ease(part(ms, 300, 1100)) : 1 - 0.3 * Math.sin(Math.PI * part(t, 1900, 700));
    if (ms > 1500) {
      const up = ease(part(t, 0, 500)), turn = part(t, 800, 400), away = part(t, 2050, 500) ** 2, long = Math.round(odd.length + (name.length - odd.length) * ease(turn));
      let shown = '';
      for (let k = 0; k < long; k++) shown += (turn === 0 ? odd[k] : turn >= (k + 1) / name.length ? name[k] : odd[Math.floor(hash(k + beat, i) * odd.length)]) ?? ' ';
      if (item.textContent !== shown) item.textContent = shown;
      item.className = turn > 0.5 ? (amber ? 'plain amber' : 'plain') : '';
      const x = wide / 2 - (long + 3) * text * 0.3 + (amber ? 1 : -1) * away * wide, y = slot.clientHeight - up * (slot.clientHeight - high);
      item.style.transform = `translate(${x}px,${y}px)`;
      item.style.visibility = 'visible';
    } else item.style.visibility = '';
    FOLDER[Math.round(open * (FOLDER.length - 1))].forEach((row, cy) => {
      const y = cy + top;
      if (y >= rows) return;
      for (let cx = 0; cx < row.length; cx++) {
        const kind = row[cx], x = cx + left;
        if (kind === '0' || x < 0 || x >= letters.cols) continue;
        const luck = hash(cx, cy), born = (1 - cy / FOLDER[0].length) * 500 + luck * 300;
        if (ms < born) continue;
        const near = hand ? Math.max(0, 1 - Math.hypot(x - hand[0], (y - hand[1]) * letters.ratio) / 10) : 0, own = kind >= 'a';
        sign(x, y, own ? kind.charCodeAt(0) - 96 : +kind, own ? AMBER : INK, own ? INK : GREEN, near, ms < born + 400 || near > 0.4 || hash(cx + slow, cy) < 0.02 ? beat : undefined);
      }
    });
  }

  function paint(ms: number, all = false): void {
    const beat = Math.floor(ms / 120);
    now = ms;
    cards.forEach((card, n) => {
      const d = n - at;
      // In a deck a card begins when it comes to light, and only what can be seen is drawn.
      if (card.began < 0 && ms > 350 + (deck ? 0 : n * 200) && (!deck || d < 0.95)) card.began = ms;
      if (deck && !fresh && Math.abs(d) >= 1) return;
      const since = all ? 1e6 : card.began < 0 ? -1 : ms - card.began;
      letters.clear();
      if (n === EXPLAIN) sort(since, beat, all); else disk(n, since, beat, all);
      letters.done();
      card.c.drawImage(letters.canvas, 0, 0);
    });
    fresh = false;
  }
  const still = () => { fresh = true; paint(1e6, true); };

  return {
    canvas: cards[0].canvas,
    fit() {
      const { clientWidth: wide, clientHeight: tall } = cards[0].canvas;
      if (!wide) return;
      const below = Math.max(...cards.map(({ el }) => { const p = el.querySelector('p')!; return p.offsetTop + p.offsetHeight; }));
      // Slim cards show the disk from nearer. It has to fit under the words, but its letters don't get smaller than 3.9 pixels.
      const slim = Math.max(64, Math.min(81, 81 - (0.79 - wide / tall) * 85)), fits = DISK.length * letters.ratio * wide / Math.max(1, tall - below);
      letters.cols = Math.round(Math.max(slim, Math.min(fits, wide / 3.9)));
      letters.fit(cards[0].canvas);
      const row = letters.cell * letters.ratio, free = Math.ceil(below / row);
      rows = Math.ceil(tall / row);
      diskAt = [Math.round((letters.cols - 81) * (letters.cols > 81 ? 0.5 : 0.18)), Math.max(free, rows - DISK.length)];
      folderAt = [Math.round(letters.cols / 2 - 38), Math.max(free + 5, rows - 40)];
      text = Math.max(11, Math.min(17, letters.cell * 2.8));
      slot.style.fontSize = `${text}px`;
      slot.style.height = `${(folderAt[1] + 6.8) * row}px`;
      high = Math.max(below + 6, slot.clientHeight - 6.8 * text);
      for (const { canvas, c } of cards) { canvas.width = letters.canvas.width; canvas.height = letters.canvas.height; c.globalCompositeOperation = 'copy'; }
      fresh = true;
      slide();
    },
    draw(ms, past) {
      for (const card of cards) {
        card.turned += past * card.push * 1.25;
        card.push = card.push < 0.01 ? 0 : card.push * Math.exp(-past / 800);
      }
      paint(ms);
      const t = (ms - cards[EXPLAIN].began - 1500 + skipped) % STAY;
      return ms < 3500 || at % 1 > 0 || cards.some((card) => card.push > 0 || card.mouse.at) || ((!deck || at === 1) && (t < 550 || t > 1850));
    },
    still,
  };
}
