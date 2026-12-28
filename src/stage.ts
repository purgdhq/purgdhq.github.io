// One clock for the whole page. It moves the screens, and draws only the pictures that can be seen.
export interface Picture {
  canvas: HTMLCanvasElement;
  /** The canvas got another size. */
  fit(): void;
  /** `ms` since it first came into view, `past` since the last time. Returns true while it needs every frame. */
  draw(ms: number, past: number): boolean;
  /** One still picture, for people who have animations turned off. */
  still(): void;
}

interface Shown { picture: Picture; screen: number; began: number; last: number; fast: boolean; resized: boolean }

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const screens = [...document.querySelectorAll<HTMLElement>('.screen')], inners = screens.map((s) => s.querySelector<HTMLElement>('.inner')!);
const shown: Shown[] = [];
const covered = screens.map(() => 0), moved = screens.map(() => 0);

/** How far each screen is covered by the next one, 0 to 1, and off screen as 1. */
function measure(): void {
  const tall = innerHeight, tops = screens.map((s) => s.getBoundingClientRect().top);
  screens.forEach((_, i) => {
    const next = i + 1 < tops.length ? tops[i + 1] : tall;
    covered[i] = tops[i] >= tall ? 1 : Math.max(0, Math.min(1, 1 - next / tall));
  });
}

function tick(now: number): void {
  requestAnimationFrame(tick);
  measure();
  inners.forEach((inner, i) => {
    // The screen below goes up too, but slower.
    const up = calm.matches || covered[i] === 1 ? 0 : Math.round(covered[i] * innerHeight * -0.45);
    if (up !== moved[i]) { moved[i] = up; inner.style.transform = up ? `translateY(${up}px)` : ''; }
    // The backgrounds are a hair short of solid, so a covered screen would shine through.
    const seen = covered[i] === 1 && screens[i].getBoundingClientRect().top < innerHeight ? '0' : '';
    if (inner.style.opacity !== seen) inner.style.opacity = seen;
  });
  for (const s of shown) {
    if (covered[s.screen] === 1) { s.last = 0; continue; }
    if (s.resized) { s.resized = false; s.picture.fit(); if (calm.matches) s.picture.still(); s.fast = true; }
    if (calm.matches) continue;
    if (!s.began) {
      // It begins once somebody can see it well.
      if (s.picture.canvas.getBoundingClientRect().top > innerHeight * 0.85) continue;
      s.began = now;
    }
    // Standing still, half the frames are enough.
    if (s.last && !s.fast && now - s.last < 30) continue;
    s.fast = s.picture.draw(now - s.began, s.last ? Math.min(100, now - s.last) : 0);
    s.last = now;
  }
}

export function show(picture: Picture): void {
  const s: Shown = { picture, screen: screens.findIndex((el) => el.contains(picture.canvas)), began: 0, last: 0, fast: true, resized: true };
  shown.push(s);
  new ResizeObserver(() => { s.resized = true; }).observe(picture.canvas);
}

export async function start(): Promise<void> {
  // A screen taller than the window scrolls to its end before the next one covers it.
  const tops = new ResizeObserver(() => inners.forEach((inner, i) => screens[i].style.setProperty('--top', `${Math.min(0, innerHeight - inner.offsetHeight)}px`)));
  inners.forEach((inner) => tops.observe(inner));
  calm.addEventListener('change', () => shown.forEach((s) => { s.resized = true; }));
  // Without the font the letters would have the wrong width, but a slow one must not hold them up for long.
  await Promise.race([document.fonts.load('600 12px "JetBrains Mono"'), new Promise((done) => setTimeout(done, 2500))]);
  requestAnimationFrame(tick);
}
