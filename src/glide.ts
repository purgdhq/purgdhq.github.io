// Getting from screen to screen. The button glides to the next one, and a page that is left between two screens
// settles on one of them. The visitor's own scrolling always wins.
const LONG = 1300, NUDGE = 40;
const AFTER = 1900; // slower for a mouse wheel or touchpad
// Moves at once, is fastest early on, and takes most of the time to settle.
const soft = (t: number) => 1 - (1 - t) ** 3 * (1 + 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), finger = matchMedia('(hover: none) and (pointer: coarse)');
const root = document.documentElement;
const screens = [...document.querySelectorAll<HTMLElement>('.screen')];
const stops = screens.map(() => Object.assign(document.createElement('div'), { className: 'stop' }));
const allStops = () => stops.forEach((stop) => { stop.style.scrollSnapAlign = ''; });
let going = 0, held = false, down = true, was = scrollY, later = 0;

function stop(): void {
  cancelAnimationFrame(going);
  going = 0;
  root.classList.remove('gliding');
}

function glideTo(top: number, most = LONG): void {
  const from = scrollY, way = top - from, long = most * Math.max(0.5, Math.min(1, Math.abs(way) / innerHeight));
  let began = 0;
  stop();
  root.classList.add('gliding'); // or the stops would hold on to it
  const step = (now: number) => {
    began ||= now;
    const t = Math.min(1, (now - began) / long);
    scrollTo({ top: from + way * soft(t), behavior: 'instant' });
    if (t < 1) going = requestAnimationFrame(step); else stop();
  };
  going = requestAnimationFrame(step);
}

/** Where each screen begins, and until where it can be read. They stick to the window, so only their heights tell. */
function places(): { from: number; to: number }[] {
  let from = 0;
  return screens.map((screen) => {
    const place = { from, to: from + Math.max(0, screen.querySelector<HTMLElement>('.inner')!.offsetHeight - innerHeight) };
    from += screen.offsetHeight;
    return place;
  });
}

/** Between two screens, goes on the way the visitor was going. After only a nudge it goes back. */
function settle(): void {
  if (going || held) return;
  allStops();
  if (finger.matches || calm.matches || (visualViewport?.scale ?? 1) > 1.01) return;
  const all = places(), i = all.findIndex((_, k) => k + 1 < all.length && scrollY > all[k].to + 1 && scrollY < all[k + 1].from - 1);
  if (i < 0) return;
  const end = all[i].to, next = all[i + 1].from;
  glideTo((down ? scrollY - end > NUDGE : next - scrollY <= NUDGE) ? next : end, AFTER);
}
/** One swipe on a touchpad, or one turn of the wheel, is one screen at a steady pace, however hard it was. */
let last = 0, size = 0, sum = 0, used = false, moved = false;
function wheel(e: WheelEvent): void {
  if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (finger.matches || calm.matches) { if (going) stop(); return; }
  const by = e.deltaMode ? e.deltaY * 16 : e.deltaY, now = performance.now();
  // A touchpad rolls on after the swipe. A pause, a turn or a sudden push is a new one.
  if (now - last > 150 || by * sum < 0 || Math.abs(by) > size * 2 + 20) { sum = 0; used = moved = false; }
  last = now;
  size = Math.abs(by);
  sum += by;
  const all = places(), i = Math.max(0, all.filter(({ from }) => scrollY >= from - 1).length - 1), { from, to } = all[i];
  // Inside a screen that is taller than the window it scrolls as usual, but one swipe doesn't run out of it.
  if (!going && !moved && (by > 0 ? scrollY < to - 1 : scrollY > from + 1 && scrollY <= to + 1)) {
    used = true;
    const edge = by > 0 ? to : from;
    if (Math.abs(by) < Math.abs(edge - scrollY)) return;
    e.preventDefault();
    return scrollTo({ top: edge, behavior: 'instant' });
  }
  e.preventDefault();
  if (used || Math.abs(sum) <= NUDGE || (going && by > 0 === down)) return;
  used = true;
  const goal = by > 0 ? all[i + 1]?.from : scrollY > to + 1 ? to : all[i - 1]?.to;
  if (goal === undefined) return;
  down = by > 0;
  moved = true;
  glideTo(goal, AFTER);
}
const wait = () => { clearTimeout(later); later = setTimeout(settle, 120); };

export function snap(): void {
  const lay = () => places().forEach(({ from }, i) => {
    stops[i].style.top = `${from}px`;
    // One that is taller than the window lets you scroll through it.
    stops[i].style.height = `${screens[i].querySelector<HTMLElement>('.inner')!.offsetHeight}px`;
  });
  lay(); // before they are in the page: the browser holds on to the first stop it finds
  screens[0].parentElement!.append(...stops);
  const sizes = new ResizeObserver(lay);
  screens.forEach((screen) => { sizes.observe(screen); sizes.observe(screen.querySelector('.inner')!); });
  addEventListener('scroll', () => {
    if (!going && scrollY !== was) down = scrollY > was;
    was = scrollY;
    if (held && finger.matches) lean();
    wait();
  }, { passive: true });
  addEventListener('wheel', wheel, { passive: false });
  for (const kind of ['touchstart', 'pointerdown', 'keydown']) addEventListener(kind, () => {
    if (going) stop();
    wait();
  }, { passive: true });
  // By itself the browser goes to the nearest stop, so a small swipe would slide back. Once the finger has clearly left a
  // screen, its stop is taken away until the page rests.
  let touched = 0;
  const lean = () => {
    const all = places(), y = scrollY;
    all.forEach(({ from, to }, i) => {
      const below = y > touched && y - to > NUDGE && y < (all[i + 1]?.from ?? 0), above = y < touched && from - y > NUDGE && y > (all[i - 1]?.to ?? from);
      stops[i].style.scrollSnapAlign = below || above ? 'none' : '';
    });
  };
  addEventListener('touchstart', () => {
    held = true;
    touched = scrollY;
    allStops();
  }, { passive: true });
  for (const kind of ['touchend', 'touchcancel']) addEventListener(kind, (e) => { held = (e as TouchEvent).touches.length > 0; wait(); }, { passive: true });
}

/** Scrolling does all of it: the button lights up, the disk spins up, and the next words rise. A click only scrolls. */
export function glide(link: HTMLAnchorElement, spin: () => void): void {
  const next = document.querySelector<HTMLElement>(link.hash)!, words = next.querySelector('h2')!;
  let left = false;
  const look = () => {
    if (left !== scrollY > 8) {
      left = !left;
      link.classList.toggle('on', left);
      if (left) spin();
    }
    // They rise once they are well in view, and again after the screen has been away.
    if (words.getBoundingClientRect().top < innerHeight * 0.85) next.classList.add('enter');
    else if (next.getBoundingClientRect().top >= innerHeight) next.classList.remove('enter');
  };
  next.classList.add('waits');
  look();
  addEventListener('scroll', look, { passive: true });

  link.addEventListener('click', (e) => {
    // Without animations, or to open a new tab, the browser does it by itself.
    if (e.ctrlKey || e.metaKey || e.shiftKey || calm.matches) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    next.focus({ preventScroll: true });
    down = true;
    glideTo(scrollY + next.getBoundingClientRect().top);
  });
}
