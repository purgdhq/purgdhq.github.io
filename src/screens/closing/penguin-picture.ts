import { Painter } from '../../art/painter';
import { PENGUIN_COLS, PENGUIN_FRAMES, PENGUIN_ROWS } from '../../art/penguin';
import { AMBER, GREEN, INK, pathGlyph } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { clamp, hash } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import { Flippers } from './flippers';
import { GROUND } from './ground';
import { SweptPaths } from './swept-paths';

/** The flippers wide open, in radians from straight down. Folded they are as far on the other side. */
const WIDE_ANGLE = (70 * Math.PI) / 180;

/** The head reaches down to this row, and turns this many cells towards the pointer. */
const HEAD_ROWS = PENGUIN_ROWS * 0.26;
const HEAD_TURN = 2.6;
/** How far away the pointer has to be, in cells, for the head to turn all the way. */
const HEAD_REACH = 49;
const TURN_MS = 250;
/** How far the body sinks while the flippers are folded, in cells. */
const SINK = 0.35;

/** A penguin that sweeps cache folders away. It looks at the pointer and flutters when it is touched. A click beside it makes it fold its flippers. */
export class PenguinPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly painter: Painter;
  private readonly flippers = new Flippers();
  private readonly paths: SweptPaths;
  private turn = 0;
  private wasTouched = false;

  constructor(screen: HTMLElement) {
    this.canvas = screen.querySelector('canvas')!;
    this.letters = new Letters(this.canvas, PENGUIN_COLS, 1.4);
    this.pointer = new Pointer(this.letters);
    this.painter = new Painter(this.letters, this.pointer, GREEN, INK);
    this.paths = new SweptPaths(this.canvas, this.letters);
    screen.addEventListener('click', (event) => {
      if ((event.target as Element).closest('.command')) return;
      if (this.isTouched) this.flippers.flutter(this.painter.now);
      else this.flippers.ask();
    });
  }

  fit(): void {
    this.letters.fit();
  }

  draw(ms: number, elapsed: number): boolean {
    const { flippers, paths, pointer } = this;
    this.painter.now = ms;
    this.greetPointer();
    const folded = flippers.foldedBy(ms, paths.hasLanded);
    const isMoving = flippers.isMoving(ms);
    paths.letCome(ms);
    this.turn += (this.turnGoal() - this.turn) * (1 - Math.exp(-elapsed / TURN_MS));
    paths.move(ms, WIDE_ANGLE * (1 - folded * 2));
    this.paint(folded);
    return isMoving || paths.isFlying(ms) || pointer.at !== null || Math.abs(this.turn) > 0.02;
  }

  drawStill(): void {
    this.painter.now = 1e6;
    this.turn = 0;
    this.paint(0);
  }

  private get isTouched(): boolean {
    const { at } = this.pointer;
    return at !== null && Math.abs(at[0] - PENGUIN_COLS / 2) < PENGUIN_COLS / 4 && at[1] > 0;
  }

  /** It flutters when the pointer comes to it. */
  private greetPointer(): void {
    const { isTouched } = this;
    if (isTouched && !this.wasTouched) this.flippers.flutter(this.painter.now);
    this.wasTouched = isTouched;
  }

  private turnGoal(): number {
    const { at } = this.pointer;
    return at ? clamp((at[0] - PENGUIN_COLS * 0.45) / HEAD_REACH, -1, 1) * HEAD_TURN : 0;
  }

  private paintGround(): void {
    const { letters, painter, pointer } = this;
    for (const { x, y, light } of GROUND) {
      if (painter.now < 500 + hash(x, y) * 500) continue;
      letters.letter(x, y, GREEN, light + pointer.glow(x, y, 9) * 0.5, pathGlyph(x, y));
    }
  }

  private paint(folded: number): void {
    const { letters, painter, pointer, turn } = this;
    const frame = Math.round((1 - folded) * (PENGUIN_FRAMES.length - 1));
    letters.clear();
    const sunk = folded * SINK;
    this.paintGround();
    for (const cell of PENGUIN_FRAMES[frame]) {
      const age = painter.ageOf(cell, PENGUIN_ROWS);
      if (age < 0) continue;
      const { x, y } = cell;
      const glow = pointer.glow(x, y + sunk, 9);
      const glyph = painter.glyphAt(cell, x, y, age, glow);
      const headX = x + turn * Math.max(0, 1 - y / HEAD_ROWS);
      const level = Math.min(9, cell.level + glow * 5);
      painter.drawCell(headX, y + sunk, level, glyph, cell.isAmber ? AMBER : GREEN);
    }
    letters.show();
  }
}
