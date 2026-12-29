import { screenOf } from '../engine/screens';
import { scrollToNow, stopGliding } from './glide';
import { currentPlace, placeOf } from './places';

let resting = currentPlace();

export function rememberPlace(): void {
  resting = currentPlace();
}

/** A window that is resized or turned keeps showing the same screen. */
export function keepPlace(): void {
  const top = placeOf(screenOf(resting.element)!, resting.element);
  if (top === resting.start) return;
  stopGliding();
  scrollToNow(top);
  rememberPlace();
}
