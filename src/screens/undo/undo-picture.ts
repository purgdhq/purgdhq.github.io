import { FOLDER_COLS, FOLDER_FRAMES, FOLDER_ROWS } from '../../art/folder';
import { Painter } from '../../art/painter';
import { cssLength, reducedMotion } from '../../engine/css';
import { GREEN, INK, PALE } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { clamp, easeOut, progress } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import { Calendar, RETURNED } from './calendar';
import { type Scene, Story } from './story';
import { tearUp } from './scraps';

/** Where things go into the folder, in cells. */
const MOUTH = { x: 33, y: 9.7 };
const APPEARED_AT = 1200;

/** The calendar, and the folder that takes the npm cache back. */
export class UndoPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly painter: Painter;
  private readonly story = new Story();
  private readonly calendar: Calendar;
  private readonly parcel: HTMLElement;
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

  draw(ms: number): boolean {
    this.painter.now = ms;
    const scene = this.story.at(ms);
    const isMoving = scene.flight !== null || scene.sinceLanding < 1500 || scene.untilNext < 1000;
    this.show(scene);
    return isMoving || this.pointer.at !== null;
  }

  drawStill(): void {
    this.painter.now = 1e6;
    this.show(this.story.still());
  }

  private show(scene: Scene): void {
    this.calendar.show(scene);
    this.moveParcel(scene.flight);
    const frame = Math.round(this.opened(scene) * (FOLDER_FRAMES.length - 1));
    this.letters.clear();
    this.painter.drawPicture(FOLDER_FRAMES[frame], FOLDER_ROWS, 0, 0, PALE);
    this.letters.show();
  }

  /** How far the folder is open: it waits for the parcel, then shuts until the next round. */
  private opened({ sinceLanding, untilNext }: Scene): number {
    const shut = easeOut(progress(sinceLanding, 0, 500));
    const reopened = easeOut(1 - progress(untilNext, 0, 900));
    const appeared = easeOut(progress(this.painter.now, 200, APPEARED_AT - 200));
    return appeared * (1 - 0.75 * shut * (1 - reopened));
  }

  private moveParcel(flight: Scene['flight']): void {
    const { style, offsetWidth: width, offsetHeight: height } = this.parcel;
    style.visibility = flight ? 'visible' : 'hidden';
    if (!flight) return;
    const { canvas, letters, calendar } = this;
    const start = calendar.middleOf(flight.from);
    const mouthX = canvas.offsetLeft + MOUTH.x * letters.cell;
    const mouthY = canvas.offsetTop + MOUTH.y * letters.rowHeight;
    const startX = clamp(start.x, width / 2, calendar.element.clientWidth - width / 2);

    const unfolded = easeOut(progress(flight.progress, 0, 0.16));
    const flown = easeOut(progress(flight.progress, 0.16, 0.81));
    const x = startX + (mouthX - startX) * flown - width / 2;
    const y = start.y + (mouthY - start.y) * flown ** 2 - Math.sin(Math.PI * flown) * this.arc;
    const inFolder = flown > 0.6 ? Math.max(0, y + height - mouthY) : 0;
    style.transform = `translate(${x}px, ${y}px)`;
    style.clipPath = `inset(0 ${(1 - unfolded) * 100}% ${inFolder}px 0)`;
  }
}
