// From the landing page to the next screen. Scrolling does all of it: the button lights up, the disk spins up, and the
// next words rise. A click on the button only scrolls, so both ways look the same.
const LONG = 1300;
// Moves at once, is fastest early on, and takes most of the time to settle.
const soft = (t: number) => 1 - (1 - t) ** 3 * (1 + 2 * t);

export function glide(link: HTMLAnchorElement, spin: () => void): void {
  const next = document.querySelector<HTMLElement>(link.hash)!, words = next.querySelector('h2')!;
  let left = false, going = 0;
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

  const stop = () => { cancelAnimationFrame(going); };
  // The visitor's own scrolling always wins.
  for (const kind of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(kind, stop, { passive: true });

  link.addEventListener('click', (e) => {
    // Without animations, or to open a new tab, the browser does it by itself.
    if (e.ctrlKey || e.metaKey || e.shiftKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    stop();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    next.focus({ preventScroll: true });
    const from = scrollY, way = next.getBoundingClientRect().top;
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / LONG);
      scrollTo({ top: from + way * soft(t), behavior: 'instant' });
      if (t < 1) going = requestAnimationFrame(step);
    };
    going = requestAnimationFrame(step);
  });
}
