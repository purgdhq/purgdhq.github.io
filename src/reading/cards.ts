import { crop } from '../art/cells';
import { DRIVE } from '../art/drive';
import { FOLDER_FRAMES } from '../art/folder';
import { OBJECTS } from '../art/objects';
import { PENGUIN_FRAMES } from '../art/penguin';
import { reducedMotion } from '../engine/css';
import { ArtPicture } from './art-picture';
import { keepInPlace } from './folds';

const [, KEY, HOURGLASS] = OBJECTS;
const OPEN_FOLDER = FOLDER_FRAMES[5];

/** One for each card, in their order. */
const ART = [PENGUIN_FRAMES[0], DRIVE, OPEN_FOLDER, HOURGLASS.cells, KEY.cells].map(crop);
const PENGUIN = 0;
/** Which one is open at first beside the others. */
const FIRST_OPEN = 1;

/** The cards stand below each other, and each one holds its answer. */
const stacked = matchMedia('(max-width: 1100px)');

/** A card with the start of its answer, in pixels. */
const ROOM_FOR_ANSWER = 380;

const answerOf = (card: HTMLAnchorElement) => document.querySelector<HTMLElement>(card.hash)!;

/** The questions at the top of the docs. Side by side they lead to the answers below, and the one that somebody points at is open. */
export function createCards(cards: HTMLAnchorElement[]): ArtPicture[] {
  const isOpen = (card: HTMLElement) => card.classList.contains('is-open');
  const pictures = cards.map((card, i) => {
    const openColor = i === PENGUIN ? 'pale' : 'ink';
    const color = () => (isOpen(card) ? openColor : 'green');
    return new ArtPicture(card.querySelector('canvas')!, ART[i], color, card);
  });

  const open = (card?: HTMLAnchorElement) => {
    for (const other of cards) {
      other.classList.toggle('is-open', other === card);
      if (stacked.matches) other.ariaExpanded = String(other === card);
      else other.removeAttribute('aria-expanded');
    }
    if (reducedMotion.matches) for (const picture of pictures) picture.drawStill();
  };
  const linkedCard = () => cards.find(({ hash }) => hash === location.hash);

  const answers = document.querySelector<HTMLElement>('.answers')!;
  const arrange = () => {
    const sections = cards.map(answerOf);
    if (stacked.matches) sections.forEach((section, i) => cards[i].after(section));
    else answers.prepend(...sections);
    open(linkedCard() ?? (stacked.matches ? undefined : cards[FIRST_OPEN]));
  };
  /** A link to an answer opens its card, and shows it from the top. */
  const followLink = () => {
    const card = linkedCard();
    if (!card) return;
    open(card);
    if (!stacked.matches) return;
    card.scrollIntoView({ behavior: 'instant' });
    keepInPlace(card);
  };

  for (const card of cards) {
    card.addEventListener('focus', () => {
      if (!stacked.matches) open(card);
    });
    card.addEventListener('pointerenter', (event) => {
      if (!stacked.matches && event.pointerType === 'mouse') open(card);
    });
    card.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!stacked.matches) {
        open(card);
        return;
      }
      event.preventDefault();
      const opens = !isOpen(card);
      keepInPlace(card, opens ? innerHeight - ROOM_FOR_ANSWER : undefined);
      open(opens ? card : undefined);
      history.replaceState(null, '', opens ? card.hash : location.pathname);
    });
  }
  arrange();
  followLink();
  stacked.addEventListener('change', arrange);
  addEventListener('hashchange', followLink);
  return pictures;
}
