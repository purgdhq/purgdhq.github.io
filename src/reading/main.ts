import { numberPicture } from '../art/number';
import { addCopyButton, setUpCopying } from '../engine/copy';
import { play } from '../engine/stage';
import { setUpBar } from '../nav/bar';
import { setUpMenu } from '../nav/menu';
import { createFooter } from '../screens/footer';
import { revealOnScroll } from '../scroll/reveal';
import { ArtPicture } from './art-picture';
import { createCards } from './cards';
import { keepInPlace } from './folds';
import { glideLinks } from './links';

const one = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const all = <T extends HTMLElement>(selector: string) => [
  ...document.querySelectorAll<T>(selector),
];

const numbers = all<HTMLCanvasElement>('canvas[data-number]').map(async (canvas) => {
  const release = canvas.closest<HTMLElement>('.release')!;
  const color = release.matches('.version:first-child > *') ? 'ink' : 'green';
  return new ArtPicture(canvas, await numberPicture(canvas.dataset.number!), () => color, release);
});

all('.command').forEach(setUpCopying);
for (const example of all('.example')) {
  addCopyButton(example, example.textContent!.trim() + '\n', 'these rules');
}
for (const command of all('#commands dt')) {
  // Ends where a name has to be typed.
  const text = command.textContent!.trim().replace(/<.*/, '');
  addCopyButton(command, text, text.trim());
}
for (const summary of all('.version summary')) {
  summary.addEventListener('click', () => keepInPlace(summary));
}

setUpBar(one('.top'), one('.to-top'));
setUpMenu(document.querySelector('.nav-menu')!);
revealOnScroll();
const cards = all<HTMLAnchorElement>('.question');
const cardPictures = cards.length ? createCards(cards) : [];
glideLinks([...cards, one('.to-top') as HTMLAnchorElement]);
play([...cardPictures, ...createFooter(one('#footer')), ...(await Promise.all(numbers))]);
