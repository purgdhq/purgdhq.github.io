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

/** The glyph at a place in the endless text of paths, or a random one that changes with every `beat`. */
export const pathGlyph = (x: number, y: number, beat?: number) =>
  PATH_GLYPHS[
    beat === undefined
      ? (x + y * 37) % PATH_GLYPHS.length
      : Math.floor(hash(x + beat, y * 5) * PATH_GLYPHS.length)
  ];
