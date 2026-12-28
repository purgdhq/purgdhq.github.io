// Getting from screen to screen. The button glides to the next one, and a page that is left between two screens
// settles on one of them. The visitor's own scrolling always wins.
const LONG = 1300, NUDGE = 40;
// After a mouse wheel or touchpad it goes slower: there the page has not been moving with a finger.
const AFTER = matchMedia('(hover: hover)').matches ? 1900 : LONG;
// Moves at once, is fastest early on, and takes most of the time to settle.
const soft = (t: number) => 1 - (1 - t) ** 3 * (1 + 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const screens = [...document.querySelectorAll<HTMLElement>('.screen')];
let going = 0, held = false, down = true, was = scrollY, later = 0;

function glideTo(top: number, most = LONG): void {
  const from = scrollY, way = top - from, long = most * Math.max(0.5, Math.min(1, Math.abs(way) / innerHeight));
  let began = 0;
  cancelAnimationFrame(going);
  const step = (now: number) => {
    began ||= now;
    const t = Math.min(1, (now - began) / long);
    scrollTo({ top: from + way * soft(t), behavior: 'instant' });
    going = t < 1 ? requestAnimationFrame(step) : 0;
  };
  going = requestAnimationFrame(step);
}

/** Between two screens, goes on the way the visitor was going. After only a nudge it goes back. */
function settle(): void {
  if (going || held || calm.matches || (visualViewport?.scale ?? 1) > 1.01) return;
  // Screens stick to the window, so only their heights tell where each one begins.
  let start = 0;
  for (const screen of screens) {
    const end = start + Math.max(0, screen.querySelector<HTMLElement>('.inner')!.offsetHeight - innerHeight);
    const next = start + screen.offsetHeight + parseFloat(getComputedStyle(screen).marginBottom);
    if (screen !== screens.at(-1) && scrollY > end + 1 && scrollY < next - 1) {
      return glideTo((down ? scrollY - end > NUDGE : next - scrollY <= NUDGE) ? next : end, AFTER);
    }
    start = next;
  }
}
const wait = () => { clearTimeout(later); later = setTimeout(settle, 120); };

export function snap(): void {
  addEventListener('scroll', () => {
    if (!going && scrollY !== was) down = scrollY > was;
    was = scrollY;
    wait();
  }, { passive: true });
  for (const kind of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(kind, () => {
    if (going) { cancelAnimationFrame(going); going = 0; }
    wait();
  }, { passive: true });
  addEventListener('touchstart', () => { held = true; }, { passive: true });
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
    glideTo(scrollY + next.getBoundingClientRect().top);
  });
}
