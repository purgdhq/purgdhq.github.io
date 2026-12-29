import { clamp } from './math';

export interface Screen {
  element: HTMLElement;
  inner: HTMLElement;
}

export const screens: Screen[] = [...document.querySelectorAll<HTMLElement>('.screen')].map(
  (element) => ({ element, inner: element.querySelector<HTMLElement>('.inner')! }),
);

export const screenOf = (target: Element) =>
  screens.find(({ element }) => element.contains(target));

/** Where a screen starts in the page. Screens are sticky, so only the heights before it tell. */
export function pageTop(screen: Screen): number {
  return screens
    .slice(0, screens.indexOf(screen))
    .reduce((top, { element }) => top + element.offsetHeight, 0);
}

/** How much taller than the window a screen is. */
export const overflow = ({ inner }: Screen) => Math.max(0, inner.offsetHeight - innerHeight);

/** For each screen how much of it the next one covers, 0 to 1. Screens still below the window count as covered. */
export function coverage(): number[] {
  const tops = screens.map(({ element }) => element.getBoundingClientRect().top);
  return tops.map((top, i) => {
    if (top >= innerHeight) return 1;
    return i + 1 < tops.length ? clamp(1 - tops[i + 1] / innerHeight) : 0;
  });
}

/** Lets screens taller than the window scroll to their end before they stick. */
export function stickAtEnd(): void {
  const observer = new ResizeObserver(() => {
    for (const { element, inner } of screens) {
      element.style.setProperty(
        '--stick-top',
        `${Math.min(0, innerHeight - inner.offsetHeight)}px`,
      );
    }
  });
  for (const { inner } of screens) observer.observe(inner);
}
