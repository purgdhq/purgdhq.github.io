// Getting from screen to screen. The button, a turn of the wheel, a swipe on a touchpad and one with a finger all glide
// to the next screen at the same speed. A page that is left between two screens settles on one of them.
const LONG = 1300, NUDGE = 40;
// Takes most of the time to settle. `push` is how fast it starts: 1 for a page that stood still.
const soft = (t: number, push: number) => 1 - (1 - t) ** 3 * (1 + (3 - push) * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const screens = [...document.querySelectorAll<HTMLElement>('.screen')];
let going = 0, held = false, down = true, was = scrollY, later = 0;
/** Pixels in a millisecond while it glides, so that a turn on the way doesn't jolt. */
let speed = 0;

function stop(): void {
  cancelAnimationFrame(going);
  going = speed = 0;
}

function glideTo(top: number, start = speed): void {
  const from = scrollY, way = top - from, long = LONG * Math.max(0.5, Math.min(1, Math.abs(way) / innerHeight));
  const push = start && way ? Math.max(-1.5, Math.min(4, start * long / way)) : 1;
  const began = performance.now();
  let before = 0, last = began;
  stop();
  down = way > 0;
  const step = (now: number) => {
    const t = Math.max(0, Math.min(1, (now - began) / long)), done = soft(t, push);
    if (t) speed = way * (done - before) / Math.max(1, now - last);
    last = now;
    before = done;
    scrollTo({ top: from + way * done, behavior: 'instant' });
    if (t < 1) going = requestAnimationFrame(step); else stop();
  };
  going = requestAnimationFrame(step);
}

/** The screen that is being read: where it begins, until where it can be read, and where a step up or down leads. */
function here(): { from: number; to: number; up?: number; next?: number } {
  // They stick to the window, so only their heights tell.
  let from = 0;
  const all = screens.flatMap((screen) => {
    const to = from + Math.max(0, screen.querySelector<HTMLElement>('.inner')!.offsetHeight - innerHeight);
    // On a phone each of the three steps is a place of its own.
    const stops = [...screen.querySelectorAll<HTMLElement>('.stop')].filter((stop) => stop.offsetTop).map((stop) => ({ from: to + stop.offsetTop, to: to + stop.offsetTop }));
    const places = [{ from, to }, ...stops];
    from += screen.offsetHeight;
    return places;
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

/** The page follows the finger, also while it glides, and glides on from there when it is lifted. */
function touch(): void {
  let x = 0, y = 0, base = 0, place = here(), mine: boolean | null = null, way = 0, flick = 0, at = 0;
  addEventListener('touchstart', (e) => {
    held = true;
    mine = e.touches.length > 1 || calm.matches || zoomed() ? false : null;
    ({ clientX: x, clientY: y } = e.touches[0]);
    way = flick = 0;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    const { clientX, clientY } = e.touches[0];
    if (mine === null) {
      const by = y - clientY;
      if (!by && x === clientX) return;
      place = here();
      // Sideways, inside a tall screen, and past the first and last screen the browser does what it always does.
      // The first move decides: after that a browser no longer lets go.
      mine = e.cancelable && Math.abs(by) >= Math.abs(clientX - x) && !inside(place, by) && (by > 0 ? place.next : place.up) !== undefined;
      if (!mine) return;
      stop();
      base = scrollY;
      at = e.timeStamp;
      y = clientY;
    }
    if (!mine) return;
    e.preventDefault();
    const now = y - clientY, long = e.timeStamp - at;
    if (long > 0) flick = flick * 0.4 + (now - way) / long * 0.6;
    way = now;
    at = e.timeStamp;
    scrollTo({ top: Math.max(place.up ?? place.from, Math.min(place.next ?? place.to, base + way)), behavior: 'instant' });
  }, { passive: false });
  for (const kind of ['touchend', 'touchcancel'] as const) addEventListener(kind, (e) => {
    held = e.touches.length > 0;
    if (held || !mine) return wait();
    mine = false;
    // Lifted after holding still, only the way it went counts. Otherwise the last movement does.
    if (e.timeStamp - at > 80 || Math.abs(flick) < 0.2) flick = 0;
    const { to, next } = here(), between = next !== undefined && scrollY > to + 1 && scrollY < next - 1;
    down = (flick || way) > 0;
    if (!between) return;
    // A nudge on a screen that stood still slides back.
    const caught = base > to + 1 && base < next - 1, back = !caught && Math.abs(way) <= NUDGE;
    glideTo(down === back ? to : next, back ? 0 : flick);
  }, { passive: true });
}

export function snap(): void {
  addEventListener('scroll', () => {
    if (!going && scrollY !== was) down = scrollY > was;
    was = scrollY;
    wait();
  }, { passive: true });
  addEventListener('wheel', wheel, { passive: false });
  addEventListener('keydown', () => { stop(); wait(); });
  touch();
}

/** The words of a screen rise once they are well in view, and again after the screen has been away. */
export function rise(): void {
  const parts = [...document.querySelectorAll<HTMLElement>('.part')].map((part) => ({ part, words: part.querySelector('h2')! }));
  const look = () => {
    for (const { part, words } of parts) {
      if (words.getBoundingClientRect().top < innerHeight * 0.85) part.classList.add('enter');
      else if (part.getBoundingClientRect().top >= innerHeight) part.classList.remove('enter');
    }
  };
  for (const { part } of parts) part.classList.add('waits');
  look();
  addEventListener('scroll', look, { passive: true });
}

/** Links to a screen glide there. On the landing page scrolling lights the button up and spins the disk, so a click only has to scroll. */
export function glide(link: HTMLAnchorElement, spin: () => void): void {
  let left = false;
  const look = () => {
    if (left === scrollY > 8) return;
    left = !left;
    link.classList.toggle('on', left);
    if (left) spin();
  };
  look();
  addEventListener('scroll', look, { passive: true });

  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) a.addEventListener('click', (e) => {
    const goal = document.querySelector<HTMLElement>(a.hash);
    // Without animations, or to open a new tab, the browser does it by itself.
    if (!goal || e.ctrlKey || e.metaKey || e.shiftKey || calm.matches) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    goal.closest<HTMLElement>('.screen')!.focus({ preventScroll: true });
    glideTo(scrollY + goal.getBoundingClientRect().top);
  });
}
