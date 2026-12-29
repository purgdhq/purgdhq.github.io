import { numberPicture } from '../art/number';
import { setUpCopying } from '../engine/copy';
import { play } from '../engine/stage';
import { setUpMenu } from '../nav/menu';
import { ArtPicture } from './art-picture';
import { createCards } from './cards';
import { keepInPlace } from './folds';

const all = <T extends HTMLElement>(selector: string) => [
  ...document.querySelectorAll<T>(selector),
];

const numbers = all<HTMLCanvasElement>('canvas[data-number]').map(async (canvas) => {
  const release = canvas.closest<HTMLElement>('.release')!;
  const color = release.matches('.version:first-child > *') ? 'ink' : 'green';
  return new ArtPicture(canvas, await numberPicture(canvas.dataset.number!), () => color, release);
});
all('.command').forEach(setUpCopying);
all('.version summary').forEach(keepInPlace);
setUpMenu(document.querySelector('.nav-menu')!);
play([...createCards(all('.question')), ...(await Promise.all(numbers))]);
