// Five bars as tall as the sizes. A click on one lights it, dims the others and opens a card with what purgd explain says.
import { GREEN, hash, INK, letters as make } from './letters';
import { pointer } from './pointer';
import type { Picture } from './stage';

// Word for word from purgd's own catalog, in the order of the bars. The sizes and names are in the page itself.
const FACTS: [state: string, ...[string, string][]][] = [
  ['Safe', ['What it is', 'Pictures, videos and files from your chats.'], ['If removed', 'Downloaded again when you open them.'], ['Comes back', 'Yes, as you use it.']],
  ['Safe', ['What it is', 'Packages that npm downloaded.'], ['If removed', 'Downloaded again when needed. Until then npm can’t install without internet.'], ['Comes back', 'Yes, as you use it.']],
  ['Safe', ['What it is', 'Rust packages that Cargo downloaded.'], ['If removed', 'Downloaded again on the next build. Until then you can’t build without internet.'], ['Comes back', 'Yes, as you use it.']],
  ['Needs a look', ['What it is', 'What Cargo built for this project.'], ['Why ask', 'Only you know whether you still work on this project.'], ['If removed', 'The next build starts from nothing, which can take a while.']],
  ['Safe', ['What it is', 'Parts of websites you visited.'], ['If removed', 'Websites load slower once.'], ['Comes back', 'Yes, as you use it.']],
];
const AMBER = 3, GROW = 800, DONE = 150 + 4 * 130 + 600 + GROW + 200;
const part = (ms: number, from: number, long: number) => Math.max(0, Math.min(1, (ms - from) / long));
const ease = (t: number) => 1 - (1 - t) ** 3;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function four(canvas: HTMLCanvasElement): Picture {
  const chart = canvas.parentElement!, card = chart.querySelector<HTMLElement>('.card')!, [name, state] = card.querySelectorAll('b, span'), list = card.querySelector('dl')!;
  const letters = make(canvas, 134, 1.4), mouse = pointer(letters);
  const bars = [...chart.querySelectorAll('button')].map((el) => {
    const size = el.querySelector('b')!, [n, unit] = size.textContent!.split(' ');
    return { el, size, n: +n, unit, mb: +n * (unit === 'GB' ? 1000 : 1), top: 0, lit: 0, dim: 0, shown: -1 };
  });
  let picked = -1, over = -1, pitch = 27, rows = 1;

  function change(): void {
    const focus = over >= 0 ? over : picked;
    bars.forEach(({ el }, i) => {
      el.classList.toggle('dim', focus >= 0 && focus !== i);
      el.setAttribute('aria-expanded', String(picked === i));
    });
    if (calm.matches) still();
  }
  function pick(i: number): void {
    // A second click lets go of it, also while the pointer is still there.
    if (picked === i) i = over = -1;
    picked = i;
    card.classList.remove('open');
    if (i >= 0) {
      const [is, ...facts] = FACTS[i];
      name.textContent = bars[i].el.querySelector('.name')!.textContent;
      state.textContent = is;
      card.classList.toggle('amber', i === AMBER);
      list.replaceChildren(...facts.flatMap((fact) => fact.map((text, k) => Object.assign(document.createElement(k ? 'dd' : 'dt'), { textContent: text }))));
      void card.offsetWidth; // so that it opens again for another bar
      card.classList.add('open');
    }
    change();
  }
  bars.forEach(({ el }, i) => {
    el.addEventListener('click', () => pick(i));
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = i; change(); } });
    el.addEventListener('pointerleave', () => { over = -1; change(); });
  });
  // A click anywhere else lets go of the bar.
  document.addEventListener('click', (e) => { if (!(e.target as Element).closest('.bar, .card')) pick(-1); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') pick(-1); });

  function paint(ms: number, past: number): void {
    const beat = Math.floor(ms / 120), slow = Math.floor(ms / 900) * 17, high = letters.cell * letters.ratio, at = mouse.at;
    const focus = over >= 0 ? over : picked, go = 1 - Math.exp(-past / 180);
    letters.clear();
    bars.forEach((bar, i) => {
      const amber = i === AMBER, from = 150 + i * 130 + (amber ? 600 : 0), t = ease(part(ms, from, GROW)), count = ease(part(ms, from + 100, GROW + 100));
      bar.lit += ((picked === i ? 1 : 0) - bar.lit) * go;
      bar.dim += ((focus >= 0 && focus !== i ? 1 : 0) - bar.dim) * go;
      if (bar.shown !== t + count) {
        bar.shown = t + count;
        bar.el.style.height = `${(canvas.clientHeight - bar.top * high) * t}px`;
        bar.el.style.opacity = t ? '' : '0';
        bar.size.textContent = `${(bar.n * count).toFixed(bar.n % 1 ? 1 : 0)} ${bar.unit}`;
      }
      if (!t) return;
      const all = rows - bar.top, first = rows - Math.floor(all * t), left = i * pitch;
      for (let y = Math.max(first, bar.top) + 1; y < rows; y++) for (let x = left + 1; x < left + pitch - 2; x++) {
        const luck = hash(x, y), row = y - bar.top - 1;
        const close = at ? Math.max(0, 1 - Math.hypot(x - at[0], (y - at[1]) * letters.ratio) / 9) : 0;
        const changing = t < 1 || close > 0.3 || hash(x + slow, y) < 0.02;
        // Bright at the top, like stairs. A picked bar is bright all the way down.
        const bright = row < all * (0.22 + 0.8 * bar.lit) + 2 * hash(x >> 2, i) && luck < 0.75 - row * 0.09 * (1 - bar.lit);
        const alpha = bright ? 1 : amber ? 0.55 + close * 0.45 : Math.min(1, 0.3 + luck * 0.35 + close * 0.6);
        letters.put(x, y, amber ? INK : GREEN, alpha, bright && !amber, changing ? beat : undefined);
      }
      // The bars that are not meant step back behind a veil in the colour of the page.
      // It runs over into the gap, where nobody sees it, so that no edge is left out.
      if (bar.dim > 0.01) for (let y = first - 1; y < rows; y++) for (let x = left; x < left + pitch; x++) letters.write(x, y, GREEN, bar.dim * 0.6, true, ' ');
    });
    letters.done();
  }
  const still = () => paint(1e6, 1e6);

  return {
    canvas,
    fit() {
      // The bars and the gaps between them are a whole number of letters wide. The style sheet says how wide a letter is.
      const wide = canvas.clientWidth, high = canvas.clientHeight, tall = high > wide * 0.8;
      pitch = Math.max(8, Math.round((wide / parseFloat(getComputedStyle(canvas).fontSize) + 1) / 5));
      letters.cols = pitch * 5 - 1;
      letters.fit();
      chart.style.columnGap = `${letters.cell}px`;
      const row = letters.cell * letters.ratio, below = parseFloat(getComputedStyle(chart).paddingBottom), most = Math.max(...bars.map((bar) => bar.mb));
      rows = Math.ceil(high / row);
      for (const bar of bars) {
        bar.top = Math.round((high - below - bar.mb / most * (high - below) * (tall ? 0.8 : 0.66)) / row);
        bar.shown = -1;
      }
    },
    draw(ms, past) {
      paint(ms, past);
      const focus = over >= 0 ? over : picked;
      return ms < DONE || mouse.at !== null || bars.some((bar, i) => Math.abs(bar.lit - +(picked === i)) > 0.01 || Math.abs(bar.dim - +(focus >= 0 && focus !== i)) > 0.01);
    },
    still,
  };
}
