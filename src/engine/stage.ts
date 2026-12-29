import { reducedMotion } from './css';
import { coverage, screens } from './screens';

/** A picture starts once its top is above this part of the window, or its screen has arrived. */
const START_LINE = 0.85;
/** Milliseconds between two pictures while nothing moves fast. */
const CALM_INTERVAL = 30;
/** How fast a covered screen moves up, compared to the one that covers it. */
const PARALLAX = 0.45;

export interface Picture {
  /** Where it is drawn: a canvas, or an element with text. */
  canvas: HTMLElement;
  /** Called when the canvas has a new size. */
  fit(): void;
  /** Returns whether something moves fast, so that it needs every frame. */
  draw(ms: number, elapsed: number): boolean;
  /** One picture without motion, for people who have animations turned off. */
  drawStill(): void;
  /** For pictures that can be hidden on a screen that is in view. */
  isVisible?(): boolean;
}

class Actor {
  private readonly screen: number;
  private startedAt: number | null = null;
  private drawnAt: number | null = null;
  private isFast = true;
  private needsFit = true;

  constructor(private readonly picture: Picture) {
    this.screen = screens.findIndex(({ element }) => element.contains(picture.canvas));
    new ResizeObserver(() => this.refit()).observe(picture.canvas);
    reducedMotion.addEventListener('change', () => this.refit());
  }

  update(now: number, covered: number[]): void {
    if (covered[this.screen] === 1) {
      this.drawnAt = null;
      return;
    }
    const isResized = this.needsFit;
    if (isResized) this.fit();
    if (reducedMotion.matches) return;
    if (!isResized && this.picture.isVisible?.() === false) return;
    if (this.hasStarted(now)) this.draw(now);
  }

  private refit(): void {
    this.needsFit = true;
  }

  private fit(): void {
    this.needsFit = false;
    this.isFast = true;
    this.picture.fit();
    if (reducedMotion.matches) this.picture.drawStill();
  }

  private hasStarted(now: number): boolean {
    if (this.startedAt !== null) return true;
    if (this.picture.isVisible?.() === false) return false;
    const hasArrived = screens[this.screen].element.getBoundingClientRect().top < 1;
    const { top } = this.picture.canvas.getBoundingClientRect();
    if (!hasArrived && top > innerHeight * START_LINE) return false;
    this.startedAt = now;
    return true;
  }

  private draw(now: number): void {
    const elapsed = this.drawnAt === null ? 0 : now - this.drawnAt;
    if (this.drawnAt !== null && !this.isFast && elapsed < CALM_INTERVAL) return;
    this.isFast = this.picture.draw(now - this.startedAt!, Math.min(100, elapsed));
    this.drawnAt = now;
  }
}

function moveCoveredScreens(covered: number[]): void {
  screens.forEach(({ element, inner }, i) => {
    // A page to read moves on its own.
    if (element.matches('.page')) return;
    const isMoving = !reducedMotion.matches && covered[i] > 0 && covered[i] < 1;
    const up = Math.round(covered[i] * innerHeight * PARALLAX);
    const transform = isMoving && up ? `translateY(${-up}px)` : '';
    if (inner.style.transform !== transform) inner.style.transform = transform;
  });
}

/** Runs all pictures on one clock, and draws only those that can be seen. */
export async function play(pictures: Picture[]): Promise<void> {
  const actors = pictures.map((picture) => new Actor(picture));
  const fontTimeout = new Promise((resolve) => setTimeout(resolve, 2500));
  await Promise.race([document.fonts.load('600 12px "JetBrains Mono"'), fontTimeout]);
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    const covered = coverage();
    moveCoveredScreens(covered);
    for (const actor of actors) actor.update(now, covered);
  };
  requestAnimationFrame(tick);
}
