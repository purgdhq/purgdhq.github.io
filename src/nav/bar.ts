import { screens } from '../engine/screens';

const INK = 'rgb(6, 18, 12)';

/** The bar takes the colors of the screen behind it, and the button to the top appears after the first screen. */
export function setUpBar(bar: HTMLElement, toTop: HTMLElement): void {
  const looks = screens.map(({ element }) => {
    const { backgroundColor, color } = getComputedStyle(element);
    return { backgroundColor, isLight: color === INK };
  });
  const update = () => {
    const tops = screens.map(({ element }) => element.getBoundingClientRect().top);
    const behind = Math.max(0, tops.filter((top) => top <= 0).length - 1);
    const height = bar.offsetHeight;
    /** How far down the bar the next screen has not covered yet. */
    const edge = Math.min(height, tops[behind + 1] ?? height);
    const shown = edge < height / 2 ? behind + 1 : behind;
    bar.style.setProperty('--behind', looks[behind].backgroundColor);
    bar.style.setProperty('--behind-ends', `${edge}px`);
    bar.dataset.screen = screens[shown].element.id;
    bar.classList.toggle('is-on-light', looks[shown].isLight);
    toTop.classList.toggle('is-shown', scrollY > innerHeight / 2);
  };
  update();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
}
