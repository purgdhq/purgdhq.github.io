// Getting from screen to screen. The button, a turn of the wheel, a swipe on a touchpad and one with a finger all glide
// to the next screen at the same speed. A page that is left between two screens settles on one of them.
const LONG = 1300, NUDGE = 40;
// Moves at once, is fastest early on, and takes most of the time to settle.
const soft = (t: number) => 1 - (1 - t) ** 3 * (1 + 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const screens = [...document.querySelectorAll<HTMLElement>('.screen')];
let going = 0, held = false, down = true, was = scrollY, later = 0;

function stop(): void {
  cancelAnimationFrame(going);
  going = 0;
}

function glideTo(top: number): void {
  const from = scrollY, way = top - from, long = LONG * Math.max(0.5, Math.min(1, Math.abs(way) / innerHeight));
  let began = 0;
  stop();
  down = way > 0;
  const step = (now: number) => {
    began ||= now;
    const t = Math.min(1, (now - began) / long);
    scrollTo({ top: from + way * soft(t), behavior: 'instant' });
    going = t < 1 ? requestAnimationFrame(step) : 0;
  };
  going = requestAnimationFrame(step);
}

/** The screen that is being read: where it begins, until where it can be read, and where a step up or down leads. */
function here(): { from: number; to: number; up?: number; next?: number } {
  // They stick to the window, so only their heights tell.
  let from = 0;
  const all = screens.map((screen) => {
    const place = { from, to: from + Math.max(0, screen.querySelector<HTMLElement>('.inner')!.offsetHeight - innerHeight) };
    from += screen.offsetHeight;
    return place;
  });
  const i = Math.max(0, all.filter((place) => scrollY >= place.from - 1).length - 1);
  return { ...all[i], up: scrollY > all[i].to + 1 ? all[i].to : all[i - 1]?.to, next: all[i + 1]?.from };
}
/** Whether a screen that is taller than the window can still scroll that way. */
const inside = ({ from, to }: { from: number; to: number }, by: number) => by > 0 ? scrollY < to - 1 : scrollY > from + 1 && scrollY <= to + 1;
const zoomed = () => (visualViewport?.scale ?? 1) > 1.01;

/** Between two screens, goes on the way the visitor was going. After only a nudge it goes back. */
function settle(): void {
  if (going || held || calm.matches || zoomed()) return;
  const { to, next } = here();
  if (next === undefined || scrollY <= to + 1 || scrollY >= next - 1) return;
  glideTo((down ? scrollY - to > NUDGE : next - scrollY <= NUDGE) ? next : to);
}
const wait = () => { clearTimeout(later); later = setTimeout(settle, 120); };

/** One swipe on a touchpad, or one turn of the wheel, is one screen, however hard it was. */
let last = 0, size = 0, sum = 0, used = false, moved = false;
function wheel(e: WheelEvent): void {
  if (e.ctrlKey || calm.matches || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const by = e.deltaMode ? e.deltaY * 16 : e.deltaY, now = performance.now();
  // A touchpad rolls on after the swipe. A pause, a turn or a sudden push is a new one.
  if (now - last > 150 || by * sum < 0 || Math.abs(by) > size * 2 + 20) { sum = 0; used = moved = false; }
  last = now;
  size = Math.abs(by);
  sum += by;
  const place = here();
  // Inside a tall screen it scrolls as usual, but one swipe doesn't run out of it.
  if (!going && !moved && inside(place, by)) {
    used = true;
    const edge = by > 0 ? place.to : place.from;
    if (Math.abs(by) < Math.abs(edge - scrollY)) return;
    e.preventDefault();
    return scrollTo({ top: edge, behavior: 'instant' });
  }
  e.preventDefault();
  if (used || Math.abs(sum) <= NUDGE || (going && by > 0 === down)) return;
  used = true;
  const goal = by > 0 ? place.next : place.up;
  if (goal === undefined) return;
  moved = true;
  glideTo(goal);
}

/** The page follows the finger, and glides on from there when it is lifted. */
function touch(): void {
  let x = 0, y = 0, base = 0, place = here(), mine: boolean | null = null, way = 0;
  addEventListener('touchstart', (e) => {
    held = true;
    mine = e.touches.length > 1 || calm.matches || zoomed() ? false : null;
    ({ clientX: x, clientY: y } = e.touches[0]);
    base = scrollY;
    place = here();
    way = 0;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    const { clientX, clientY } = e.touches[0];
    if (mine === false) return;
    way = y - clientY;
    if (mine === null) {
      if (Math.max(Math.abs(way), Math.abs(clientX - x)) < 3) return;
      // Sideways, inside a tall screen, and past the first and last screen the browser does what it always does.
      mine = Math.abs(way) > Math.abs(clientX - x) && !inside(place, way) && (way > 0 ? place.next : place.up) !== undefined;
      if (!mine) return;
    }
    if (e.cancelable) e.preventDefault();
    scrollTo({ top: Math.max(place.up ?? place.from, Math.min(place.next ?? place.to, base + way)), behavior: 'instant' });
  }, { passive: false });
  for (const kind of ['touchend', 'touchcancel'] as const) addEventListener(kind, (e) => {
    held = e.touches.length > 0;
    if (held || !mine || Math.abs(way) <= NUDGE) return wait();
    mine = false;
    const goal = way > 0 ? place.next : place.up;
    if (goal !== undefined) glideTo(goal);
  }, { passive: true });
}

export function snap(): void {
  addEventListener('scroll', () => {
    if (!going && scrollY !== was) down = scrollY > was;
    was = scrollY;
    wait();
  }, { passive: true });
  addEventListener('wheel', wheel, { passive: false });
  for (const kind of ['touchstart', 'pointerdown', 'keydown']) addEventListener(kind, () => { stop(); wait(); }, { passive: true });
  touch();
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
    glideTo(scrollY + next.getBoundingClientRect().top);
  });
}
