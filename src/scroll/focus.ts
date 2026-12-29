import { overflow, pageTop, screenOf } from '../engine/screens';
import { goTo } from './glide';

/** Shows the screen of what the keyboard has reached. The browser can't tell that a screen is covered, or has not arrived yet. */
export function showFocus(event: FocusEvent): void {
  const element = event.target as HTMLElement;
  const screen = screenOf(element);
  if (!screen || element === screen.element || !element.matches(':focus-visible')) return;
  const top = pageTop(screen);
  if (overflow(screen) === 0 && Math.abs(scrollY - top) > 1) goTo(top);
}
