import { reducedMotion } from '../engine/css';
import { glideTo, scrolling } from './glide';
import { isZoomed, NUDGE, placesAround } from './places';

const PAUSE_MS = 120;
let timer = 0;

/** A page left between two places goes on the way it was going. After only a nudge it goes back. */
function settle(): void {
  if (scrolling.isGliding || scrolling.isHeld || reducedMotion.matches || isZoomed()) return;
  const around = placesAround();
  if (!around) return;
  const { above, below } = around;
  const goesDown = scrolling.isDown ? scrollY - above > NUDGE : below - scrollY <= NUDGE;
  glideTo(goesDown ? below : above);
}

export function settleSoon(): void {
  clearTimeout(timer);
  timer = setTimeout(settle, PAUSE_MS);
}
