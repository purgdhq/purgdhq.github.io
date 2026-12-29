import { reducedMotion } from '../../engine/css';
import { clamp } from '../../engine/math';
import { overflow, pageTop, screens } from '../../engine/screens';

/** On a tall window the cards lie on each other, and scrolling lifts them off. On a wide one they lie side by side. */
export class Deck {
  readonly cards: HTMLElement[];
  private readonly screen;
  private readonly secondStop: HTMLElement;
  private readonly marks: HTMLElement[];
  /** How far to scroll for one card, or 0 when they lie side by side. */
  private step = -1;
  /** 0 when the first card is on top, 2 for the last. */
  private position = 0;

  private get isStacked(): boolean {
    return this.step > 0;
  }

  constructor(element: HTMLElement) {
    this.screen = screens.find((screen) => screen.element === element)!;
    this.cards = [...element.querySelectorAll<HTMLElement>('.step')];
    this.marks = [...element.querySelectorAll<HTMLElement>('.mark-fill')];
    this.secondStop = element.querySelectorAll<HTMLElement>('.stop')[1];
    const update = () => this.update();
    addEventListener('scroll', update, { passive: true });
    reducedMotion.addEventListener('change', update);
    new ResizeObserver(update).observe(this.screen.inner);
    update();
  }

  /** Whether more than the edge of a card can be seen. */
  isVisible(card: number): boolean {
    return !this.isStacked || Math.abs(card - this.position) < 0.95;
  }

  /** How long a card waits before its picture starts, so that they don't all start at once. */
  delay(card: number): number {
    if (this.isStacked) return card === 0 ? 350 : 0;
    return 350 + card * 200;
  }

  private update(): void {
    const step = this.secondStop.offsetTop;
    const scrolled = scrollY - pageTop(this.screen) - overflow(this.screen);
    const exact = step > 0 ? clamp(scrolled / step, 0, this.cards.length - 1) : 0;
    const position = reducedMotion.matches ? Math.round(exact) : exact;
    if (step === this.step && position === this.position) return;
    this.step = step;
    this.position = position;
    this.cards.forEach((card, i) => this.moveCard(card, i - this.position));
    this.marks.forEach((mark, i) => {
      mark.style.transform = `scaleX(${clamp(1 + this.position - i)})`;
    });
  }

  /** `depth` is 0 on top, 1 for the card below it, and -1 when it is lifted off. */
  private moveCard({ style }: HTMLElement, depth: number): void {
    if (!this.isStacked) {
      style.transform = style.visibility = '';
      style.setProperty('--shade', '0');
      return;
    }
    const lifted = `translate3d(0, ${depth * innerHeight}px, 0) rotate(${depth * 5}deg) scale(${1 + depth * 0.05})`;
    const waiting = `translate3d(0, ${depth * 15}px, 0) scale(${1 - depth * 0.055})`;
    style.transform = depth < 0 ? lifted : waiting;
    style.visibility = depth <= -0.999 ? 'hidden' : '';
    style.setProperty('--shade', String(clamp(depth) * 0.45));
  }
}
