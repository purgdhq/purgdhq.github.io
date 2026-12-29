import { FOLDER_FRAMES, FOLDER_ROWS } from '../../art/folder';
import { Painter } from '../../art/painter';
import { TRASH_FRAMES, TRASH_ROWS } from '../../art/trash';
import { cssLength, reducedMotion } from '../../engine/css';
import { GREEN, INK, PALE } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { clamp, easeInOut, easeOut, progress } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import { Calendar } from './calendar';
import { drawCrumbling } from './crumble';
import { tearUp } from './scraps';
import { type Scene, Story } from './story';
import { CLEANED } from './trash-items';

/** Where things go in, in cells from the corner of each picture. */
const TRASH_MOUTH = { x: 19, y: 11.5 };
const FOLDER_MOUTH = { x: 36, y: 25 };
/** The part of the folder picture that has something in it. */
const FOLDER_RIGHT = 69;
const FOLDER_BOTTOM = 44;

const ALMOST_SHUT = 0.25;
const FOLD_MS = 170;

/** The calendar, and below it the Trash and the folder with the things that fly between them. */
export class UndoPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly trashPainter: Painter;
  private readonly folderPainter: Painter;
  private readonly story = new Story();
  private readonly calendar: Calendar;
  private readonly parcels: HTMLElement[];
  private now = 0;
  /** How far the folder is open, 0 to 1. */
  private opened = 0;
  /** How high the parcels fly, in pixels. */
  private arc = 0;

  constructor(element: HTMLElement) {
    this.canvas = element.querySelector('canvas')!;
    this.letters = new Letters(this.canvas, 1, 1.41);
    this.pointer = new Pointer(this.letters);
    this.trashPainter = new Painter(this.letters, this.pointer, PALE, INK);
    this.folderPainter = new Painter(this.letters, this.pointer, GREEN, INK);
    this.calendar = new Calendar(element, (day) => {
      this.story.pick(day, this.now);
      if (reducedMotion.matches) this.drawStill();
    });
    this.parcels = CLEANED.map(({ folder }) => {
      const parcel = document.createElement('span');
      parcel.className = 'parcel';
      parcel.textContent = folder;
      parcel.ariaHidden = 'true';
      return parcel;
    });
    element.append(...this.parcels);
    const card = element.querySelector<HTMLElement>('.ask-card')!;
    element.querySelector('.scraps')!.append(...tearUp(card));
  }

  fit(): void {
    const { canvas, letters } = this;
    letters.cols = Math.max(1, Math.round(canvas.clientWidth / cssLength(canvas, '--cell')));
    letters.fit();
    this.arc = cssLength(canvas.parentElement!, '--arc');
  }

  draw(ms: number, elapsed: number): boolean {
    this.now = ms;
    const scene = this.story.at(ms);
    const target = scene.isFolderOpen ? 1 : ALMOST_SHUT;
    this.opened += (target - this.opened) * (1 - Math.exp(-elapsed / FOLD_MS));
    this.show(scene);
    const isFolding = Math.abs(target - this.opened) > 0.01;
    const isFlying = scene.positions.some((position) => position > 0 && position < 1);
    const isEmptying = scene.emptied > 0 && scene.emptied < 1;
    return isFolding || isFlying || isEmptying || this.pointer.at !== null;
  }

  drawStill(): void {
    this.now = 1e6;
    this.opened = ALMOST_SHUT;
    this.show(this.story.still());
  }

  private get trashTop(): number {
    return this.letters.rows - TRASH_ROWS;
  }

  private get folderTop(): number {
    return this.letters.rows - FOLDER_BOTTOM;
  }

  private get folderLeft(): number {
    return this.letters.cols - FOLDER_RIGHT;
  }

  private show(scene: Scene): void {
    const { letters, trashPainter, folderPainter } = this;
    this.calendar.show(scene);
    scene.positions.forEach((position, i) => this.moveParcel(this.parcels[i], position));
    trashPainter.now = folderPainter.now = this.now;
    const trash = TRASH_FRAMES[scene.emptied > 0 ? 0 : scene.sheetsInTrash];
    const folder = FOLDER_FRAMES[Math.round(this.opened * (FOLDER_FRAMES.length - 1))];
    letters.clear();
    trashPainter.drawPicture(trash, TRASH_ROWS, 0, this.trashTop, GREEN);
    if (scene.emptied > 0) {
      const sheets = TRASH_FRAMES[scene.sheetsInTrash];
      drawCrumbling(trashPainter, sheets, this.trashTop, scene.emptied);
    }
    folderPainter.drawPicture(folder, FOLDER_ROWS, this.folderLeft, this.folderTop, PALE);
    letters.show();
  }

  /** Moves a parcel along an arc, from the Trash at 0 to the folder at 1. It is small when it goes in or out. */
  private moveParcel(parcel: HTMLElement, position: number): void {
    const { style } = parcel;
    const isFlying = position > 0 && position < 1;
    style.visibility = isFlying ? 'visible' : 'hidden';
    if (!isFlying) return;
    const { canvas, letters } = this;
    const { cell, rowHeight } = letters;
    const flown = easeInOut(position);
    const scale = 0.3 + 0.7 * easeOut(progress(Math.min(flown, 1 - flown), 0, 0.3));
    const width = parcel.offsetWidth * scale;
    const height = parcel.offsetHeight * scale;
    const between = (trash: number, folder: number) => trash + (folder - trash) * flown;
    const middle = between(TRASH_MOUTH.x, this.folderLeft + FOLDER_MOUTH.x) * cell;
    const trashY = canvas.offsetTop + (this.trashTop + TRASH_MOUTH.y) * rowHeight;
    const folderY = canvas.offsetTop + (this.folderTop + FOLDER_MOUTH.y) * rowHeight;

    const x = clamp(middle - width / 2, 0, canvas.clientWidth - width);
    const y = between(trashY, folderY) - Math.sin(Math.PI * flown) * (this.arc + height);
    const inside = Math.max(0, y + height - (flown < 0.5 ? trashY : folderY));
    style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    style.clipPath = `inset(0 0 ${inside / scale}px)`;
  }
}
