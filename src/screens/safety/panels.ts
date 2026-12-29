const STAY_MS = 5000;

/** Four questions, of which one is open. They take turns until someone picks one. */
export class Panels {
  readonly elements: HTMLElement[];
  private open = 0;
  private openedAt: number | null = null;
  private isPicked = false;

  constructor(
    screen: HTMLElement,
    private readonly onChange: () => void,
  ) {
    this.elements = [...screen.querySelectorAll<HTMLElement>('.panel')];
    this.elements.forEach((element, i) => {
      element.addEventListener('click', () => this.pick(i));
      element.addEventListener('focusin', () => this.pick(i));
      element.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') this.pick(i);
      });
    });
  }

  isOpen(index: number): boolean {
    return this.open === index;
  }

  /** Opens the next one once this one could be read. */
  takeTurns(now: number): void {
    this.openedAt ??= now;
    if (this.isPicked || now - this.openedAt < STAY_MS) return;
    this.openedAt = now;
    this.show((this.open + 1) % this.elements.length);
  }

  private pick(index: number): void {
    this.isPicked = true;
    this.show(index);
  }

  private show(index: number): void {
    if (index === this.open) return;
    this.open = index;
    this.elements.forEach((element, i) => {
      element.classList.toggle('is-open', i === index);
      element.querySelector('button')!.setAttribute('aria-expanded', String(i === index));
    });
    this.onChange();
  }
}
