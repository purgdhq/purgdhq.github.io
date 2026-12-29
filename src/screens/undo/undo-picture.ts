import { FOLDER_COLS, FOLDER_FRAMES, FOLDER_ROWS } from '../../art/folder';
import { Painter } from '../../art/painter';
import { cssLength, reducedMotion } from '../../engine/css';
import { GREEN, INK, PALE } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { clamp, easeInOut, easeOut, progress } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import { Calendar, RETURNED } from './calendar';
import { type Flight, type Scene, Story } from './story';
import { tearUp } from './scraps';

/** Where things go into the folder, in cells. */
const MOUTH = { x: 33, y: 9.7 };
const ALMOST_SHUT = 0.25;
const FOLD_MS = 170;

/** The calendar, and the folder that the npm cache leaves and comes back to. */
export class UndoPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly painter: Painter;
  private readonly story = new Story();
  private readonly calendar: Calendar;
  private readonly parcel: HTMLElement;
  /** How far the folder is open, 0 to 1. */
  private opened = 0;
  /** How high the parcel flies, in pixels. */
  private arc = 0;

  constructor(element: HTMLElement) {
    this.canvas = element.querySelector('canvas')!;
    this.letters = new Letters(this.canvas, FOLDER_COLS, 1.41);
    this.pointer = new Pointer(this.letters);
    this.painter = new Painter(this.letters, this.pointer, GREEN, INK);
    this.parcel = element.querySelector<HTMLElement>('.parcel')!;
    this.parcel.textContent = RETURNED.folder;
    this.calendar = new Calendar(element, (day) => {
      this.story.pick(day, this.painter.now);
      if (reducedMotion.matches) this.drawStill();
    });
    const card = element.querySelector<HTMLElement>('.ask-card')!;
    element.querySelector('.scraps')!.append(...tearUp(card));
  }

  fit(): void {
    this.letters.fit();
    this.arc = cssLength(this.calendar.element, '--arc');
  }

  draw(ms: number, elapsed: number): boolean {
    this.painter.now = ms;
    const scene = this.story.at(ms);
    const target = scene.isFolderOpen ? 1 : ALMOST_SHUT;
    this.opened += (target - this.opened) * (1 - Math.exp(-elapsed / FOLD_MS));
    this.show(scene);
    const isFolding = Math.abs(target - this.opened) > 0.01;
    return isFolding || scene.flight !== null || this.pointer.at !== null;
  }

  drawStill(): void {
    this.painter.now = 1e6;
    this.opened = ALMOST_SHUT;
    this.show(this.story.still());
  }

  private show(scene: Scene): void {
    this.calendar.show(scene);
    this.moveParcel(scene.flight);
    const frame = Math.round(this.opened * (FOLDER_FRAMES.length - 1));
    this.letters.clear();
    this.painter.drawPicture(FOLDER_FRAMES[frame], FOLDER_ROWS, 0, 0, PALE);
    this.letters.show();
  }

  private moveParcel(flight: Flight | null): void {
    const { style, offsetWidth: width, offsetHeight: height } = this.parcel;
    style.visibility = flight ? 'visible' : 'hidden';
    if (!flight) return;
    const { canvas, letters, calendar } = this;
    const day = calendar.middleOf(flight.day);
    const dayX = clamp(day.x, width / 2, calendar.element.clientWidth - width / 2);
    const mouthX = canvas.offsetLeft + MOUTH.x * letters.cell;
    const mouthY = canvas.offsetTop + MOUTH.y * letters.rowHeight;

    const unfolded = easeOut(progress(flight.position, 0, 0.16));
    const flown = easeInOut(progress(flight.position, 0.12, 0.88));
    const x = dayX + (mouthX - dayX) * flown - width / 2;
    const y = day.y - height / 2 + (mouthY - day.y + height / 2) * flown - this.archAt(flown);
    const inFolder = flown > 0.6 ? Math.max(0, y + height - mouthY) : 0;
    style.transform = `translate(${x}px, ${y}px)`;
    style.clipPath = `inset(0 ${(1 - unfolded) * 100}% ${inFolder}px 0)`;
  }

  private archAt(flown: number): number {
    return Math.sin(Math.PI * flown) * this.arc;
  }
}
