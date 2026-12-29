import { hash } from './math';

export const INK = 0;
export const GREEN = 1;
export const AMBER = 2;
export const PALE = 3;
export const PALETTE = ['#0b0d0f', '#4ade80', '#fbbf24', '#f2f3f5'];

const PATHS =
  '~/.npm/_cacache/~/.cargo/registry/~/.cache/pip/node_modules/target/debug/~/Downloads/~/.gradle/caches/';
const LABELS = ' …-.0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/** Every character that can be drawn. A glyph is its index in here. */
export const GLYPHS = [...new Set(PATHS + LABELS)].join('');

export const glyphOf = (character: string) => GLYPHS.indexOf(character);
export const BLANK = glyphOf(' ');

const PATH_GLYPHS = [...PATHS].map(glyphOf);

/** Letters that change take a new form with every beat. */
export const beatAt = (ms: number) => Math.floor(ms / 120);

/** Whether a cell changes by itself for a moment. At any time it is this `share` of all cells. */
export const isFlickering = (x: number, y: number, ms: number, share: number) =>
  hash(x + Math.floor(ms / 900) * 17, y) < share;

/** The glyph at a place in the endless text of paths. While it `isChanging` it is a random one. */
export const pathGlyph = (x: number, y: number, ms = 0, isChanging = false) =>
  PATH_GLYPHS[
    isChanging
      ? Math.floor(hash(x + beatAt(ms), y * 5) * PATH_GLYPHS.length)
      : (x + y * 37) % PATH_GLYPHS.length
  ];
