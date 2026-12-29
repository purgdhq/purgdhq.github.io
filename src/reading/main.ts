import { numberPicture } from '../art/number';
import { setUpCopying } from '../engine/copy';
import { play } from '../engine/stage';
import { ArtPicture } from './art-picture';
import { createCards } from './cards';

const all = <T extends HTMLElement>(selector: string) => [
  ...document.querySelectorAll<T>(selector),
];

const numbers = all<HTMLCanvasElement>('canvas[data-number]').map(async (canvas) => {
  const color = canvas.closest('.version:first-child') ? 'ink' : 'green';
  return new ArtPicture(canvas, await numberPicture(canvas.dataset.number!), () => color);
});
all('.command').forEach(setUpCopying);
play([...createCards(all('.question')), ...(await Promise.all(numbers))]);
