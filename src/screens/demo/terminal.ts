import { reducedMotion } from '../../engine/css';
import { clamp } from '../../engine/math';
import type { Picture } from '../../engine/stage';
import { type Row, scripts, TRASH } from './scripts';

const FIRST_LETTER_AT = 600;
const LETTER_MS = 95;
const ENTER_AFTER_MS = 350;
const KEY_SHOWN_MS = 900;
const STARTS_AFTER_MS = 700;
/** Where the terminal is a narrow one, as in `demo.css`. */
const NARROW = matchMedia('(max-aspect-ratio: 11/10), (max-width: 600px), (max-height: 500px)');
/** How long the end can be read. */
const STAY_MS = 4500;
const LEAVE_MS = 500;

/** Plays the scripts one after the other. The buttons beside it start one of them. */
export class Terminal implements Picture {
  readonly canvas: HTMLElement;
  private readonly tabs: HTMLElement[];
  private readonly key: HTMLElement;
  private readonly prompt = document.createElement('div');
  private lines: HTMLElement[] = [];
  private scripts = scripts(NARROW.matches);
  private playing = 0;
  private time = 0;

  constructor(screen: HTMLElement) {
    this.canvas = screen.querySelector('pre')!;
    this.key = screen.querySelector('.demo-key')!;
    this.tabs = [...screen.querySelectorAll<HTMLElement>('.demo-tab')];
    this.tabs.forEach((tab, i) => tab.addEventListener('click', () => this.play(i)));
    for (const link of document.querySelectorAll(`a[href="#${screen.id}"]`)) {
      link.addEventListener('click', () => this.play(TRASH));
    }
    NARROW.addEventListener('change', () => {
      this.scripts = scripts(NARROW.matches);
      this.play(this.playing);
    });
    this.play(0);
  }

  fit(): void {}

  draw(_ms: number, elapsed: number): boolean {
    this.time += elapsed;
    if (this.time >= this.duration) this.play((this.playing + 1) % this.scripts.length);
    else this.show();
    return false;
  }

  drawStill(): void {
    this.time = this.startsAt + this.script.end;
    this.show();
  }

  private get script() {
    return this.scripts[this.playing];
  }

  private get enterAt(): number {
    return FIRST_LETTER_AT + this.script.command.length * LETTER_MS + ENTER_AFTER_MS;
  }

  private get startsAt(): number {
    return this.enterAt + STARTS_AFTER_MS;
  }

  private get duration(): number {
    return this.startsAt + this.script.end + STAY_MS;
  }

  private play(index: number): void {
    this.playing = index;
    this.time = 0;
    this.lines = this.script.rows.map(() => document.createElement('div'));
    this.canvas.replaceChildren(this.prompt, ...this.lines);
    this.tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    if (reducedMotion.matches) this.drawStill();
    else this.show();
  }

  private show(): void {
    const now = this.time - this.startsAt;
    this.showPrompt();
    this.script.rows.forEach((row, i) => this.showRow(this.lines[i], row, now));
    this.showKey(now);
    this.canvas.classList.toggle('is-leaving', this.time > this.duration - LEAVE_MS);
    this.tabs[this.playing].style.setProperty('--played', String(this.time / this.duration));
  }

  private showPrompt(): void {
    const { command } = this.script;
    const typed = clamp(Math.ceil((this.time - FIRST_LETTER_AT) / LETTER_MS), 0, command.length);
    const cursor = this.time < this.startsAt ? '<i class="cursor"> </i>' : '';
    setHtml(this.prompt, `<i class="g">$</i> ${command.slice(0, typed)}${cursor}`);
  }

  private showRow(line: HTMLElement, { at, html }: Row, now: number): void {
    line.classList.toggle('is-shown', now >= at);
    setHtml(line, html(Math.max(0, now)));
  }

  private showKey(now: number): void {
    const enter = { at: this.enterAt - this.startsAt, name: 'Enter' };
    const key = [enter, ...this.script.keys].find(({ at }) => now >= at && now < at + KEY_SHOWN_MS);
    this.key.classList.toggle('is-pressed', key !== undefined);
    if (key) this.key.textContent = key.name;
  }
}

const shown = new WeakMap<HTMLElement, string>();

function setHtml(element: HTMLElement, html: string): void {
  if (shown.get(element) === html) return;
  shown.set(element, html);
  element.innerHTML = html;
}
