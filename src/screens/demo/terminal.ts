import { reducedMotion } from '../../engine/css';
import type { Picture } from '../../engine/stage';
import { COMMANDS, Recording } from './recording';

const isSmall = matchMedia('(max-aspect-ratio: 11/10), (max-width: 600px), (max-height: 500px)');

/** Plays the recordings one after the other. The buttons beside it start one of them. */
export class Terminal implements Picture {
  readonly canvas: HTMLElement;
  private readonly tabs: HTMLElement[];
  private recordings: Recording[] = [];
  private playing = 0;
  private time = 0;
  private shown = '';

  constructor(private readonly screen: HTMLElement) {
    this.canvas = screen.querySelector('pre')!;
    this.tabs = [...screen.querySelectorAll<HTMLElement>('.demo-tab')];
    this.tabs.forEach((tab, i) => tab.addEventListener('click', () => this.play(i)));
    for (const link of document.querySelectorAll(`a[href="#${screen.id}"]`)) {
      link.addEventListener('click', () => this.play(COMMANDS.indexOf('trash')));
    }
    isSmall.addEventListener('change', () => this.load());
    this.load();
  }

  fit(): void {}

  draw(_ms: number, elapsed: number): boolean {
    this.time += elapsed;
    if (this.time >= this.recordings[this.playing].duration) {
      this.play((this.playing + 1) % COMMANDS.length);
    }
    this.show();
    return false;
  }

  drawStill(): void {
    this.time = this.recordings[this.playing].duration;
    this.show();
  }

  private load(): void {
    const size = isSmall.matches ? 'small' : 'wide';
    this.recordings = COMMANDS.map((command) => new Recording(command, size));
  }

  private play(index: number): void {
    this.playing = index;
    this.time = 0;
    this.tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    if (reducedMotion.matches) this.drawStill();
    else this.show();
  }

  private show(): void {
    const recording = this.recordings[this.playing];
    const html = recording.screenAt(this.time);
    if (html !== this.shown) this.canvas.innerHTML = this.shown = html;
    this.screen.style.setProperty('--played', String(this.time / recording.duration));
  }
}
