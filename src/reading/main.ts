import guide from '../../build/guide.md?raw';
import { numberPicture } from '../art/number';
import { addCopyButton, setUpCopyButton, setUpCopying } from '../engine/copy';
import { play } from '../engine/stage';
import { setUpBar } from '../nav/bar';
import { setUpMenu } from '../nav/menu';
import { createFooter } from '../screens/footer';
import { revealOnScroll } from '../scroll/reveal';
import { ArtPicture } from './art-picture';
import { createCards } from './cards';
import { glideLinks } from './links';
import { setUpVersions } from './versions';

const one = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const all = <T extends HTMLElement>(selector: string) => [
  ...document.querySelectorAll<T>(selector),
];

const numbers = all<HTMLCanvasElement>('canvas[data-number]').map(async (canvas) => {
  const release = canvas.closest<HTMLElement>('.release')!;
  const color = release.matches('.version:first-child > *') ? 'ink' : 'green';
  return new ArtPicture(canvas, await numberPicture(canvas.dataset.number!), () => color, release);
});

all('.command:has(code)').forEach(setUpCopying);
for (const button of all('.copy-guide')) setUpCopyButton(button, guide);
for (const example of all('.example')) {
  addCopyButton(example, example.textContent!.trim() + '\n', 'these rules');
}
for (const command of all('#commands dt')) {
  // Ends where a name has to be typed.
  const text = command.textContent!.trim().replace(/<.*/, '');
  addCopyButton(command, text, text.trim());
}
setUpVersions(all('.version'));

setUpBar(one('.top'), one('.to-top'));
setUpMenu(document.querySelector('.nav-menu')!);
revealOnScroll();
const cards = all<HTMLAnchorElement>('.question');
const cardPictures = cards.length ? createCards(cards) : [];
glideLinks([...cards, one('.to-top') as HTMLAnchorElement]);
play([...cardPictures, ...createFooter(one('#footer')), ...(await Promise.all(numbers))]);
