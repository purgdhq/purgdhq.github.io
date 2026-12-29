import { crop } from '../art/cells';
import { DRIVE } from '../art/drive';
import { FOLDER_FRAMES } from '../art/folder';
import { OBJECTS } from '../art/objects';
import { PENGUIN_FRAMES } from '../art/penguin';
import { reducedMotion } from '../engine/css';
import { ArtPicture } from './art-picture';

const [, KEY, HOURGLASS] = OBJECTS;
const OPEN_FOLDER = FOLDER_FRAMES[5];

/** One for each card, in their order. */
const ART = [PENGUIN_FRAMES[0], DRIVE, OPEN_FOLDER, HOURGLASS.cells, KEY.cells].map(crop);
const PENGUIN = 0;

/** The questions at the top of the docs. The one that somebody points at is open. */
export function createCards(cards: HTMLElement[]): ArtPicture[] {
  const isOpen = (card: HTMLElement) => card.classList.contains('is-open');
  const pictures = cards.map((card, i) => {
    const openColor = i === PENGUIN ? 'pale' : 'ink';
    const color = () => (isOpen(card) ? openColor : 'green');
    return new ArtPicture(card.querySelector('canvas')!, ART[i], color, card);
  });
  const open = (card: HTMLElement) => {
    if (isOpen(card)) return;
    for (const other of cards) other.classList.toggle('is-open', other === card);
    if (reducedMotion.matches) for (const picture of pictures) picture.drawStill();
  };
  for (const card of cards) {
    card.addEventListener('focus', () => open(card));
    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') open(card);
    });
  }
  return pictures;
}
