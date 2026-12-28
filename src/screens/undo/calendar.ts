import { formatSize, type Item, ITEMS, megabytes, needsLook } from '../../data/items';
import { CLEANED_ON, EMPTIED_ON, type Scene } from './story';

const DAYS = 28;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** On a wide window the messages and the folder stand in front of these. */
const BEHIND = [20, 21, 25, 26, 27, 28];

const cleaned = ITEMS.filter((item) => !needsLook(item));
export const RETURNED = ITEMS.find(({ name }) => name === 'npm cache')!;
const deleted = cleaned.filter((item) => item !== RETURNED);

const totalSize = (items: Item[]) =>
  `${(items.reduce((sum, item) => sum + megabytes(item), 0) / 1000).toFixed(1)} GB`;

const NOTES = {
  plain: '',
  trash: 'In the Trash',
  cleaned: `${totalSize(cleaned)} cleaned`,
  back: `${formatSize(RETURNED)} back`,
  freed: `${totalSize(deleted)} freed`,
};
type DayState = keyof typeof NOTES;

function stateOf(day: number, scene: Scene): DayState {
  if (day === CLEANED_ON) return 'cleaned';
  if (day === scene.backOn) return 'back';
  if (day === EMPTIED_ON && scene.isTorn) return 'freed';
  return day > CLEANED_ON && day <= EMPTIED_ON ? 'trash' : 'plain';
}

function textElement(tag: string, className: string, text = ''): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/** Every day on which the npm cache lies in the Trash is a button that brings it back. */
class Day {
  readonly element: HTMLElement;
  private readonly note = textElement('span', 'day-note');
  private state: DayState | null = null;

  constructor(
    readonly number: number,
    onPick: (day: number) => void,
  ) {
    const canPick = number > CLEANED_ON && number < EMPTIED_ON;
    this.element = textElement(canPick ? 'button' : 'div', 'day');
    this.element.append(textElement('b', 'day-number', String(number)), this.note);
    this.element.classList.toggle('is-behind', BEHIND.includes(number));
    this.element.style.setProperty('--day', String(number));
    if (!canPick) return;
    this.element.append(textElement('span', 'day-offer', 'Bring it back'));
    this.element.setAttribute('aria-label', `Bring the ${RETURNED.name} back on day ${number}`);
    this.element.addEventListener('click', () => onPick(number));
  }

  show(state: DayState): void {
    if (state === this.state) return;
    if (this.state) this.element.classList.remove(`is-${this.state}`);
    this.element.classList.add(`is-${state}`);
    this.note.textContent = NOTES[state];
    this.state = state;
  }
}

/** A month of days, with the messages that open on it. */
export class Calendar {
  private readonly days: Day[];

  constructor(
    readonly element: HTMLElement,
    onPick: (day: number) => void,
  ) {
    this.days = Array.from({ length: DAYS }, (_, i) => new Day(i + 1, onPick));
    this.days.forEach(({ element }, i) => {
      element.style.gridArea = `${Math.floor(i / 7) + 2} / ${(i % 7) + 1}`;
    });
    const weekdays = WEEKDAYS.map((name, i) => {
      const weekday = textElement('span', 'weekday', name[0]);
      weekday.append(textElement('span', 'weekday-rest', name.slice(1)));
      weekday.style.gridArea = `1 / ${i + 1}`;
      weekday.ariaHidden = 'true';
      return weekday;
    });
    element.prepend(...weekdays, ...this.days.map((day) => day.element));
    for (const size of element.querySelectorAll('.deleted-size')) {
      size.textContent = totalSize(deleted);
    }
  }

  show(scene: Scene): void {
    for (const day of this.days) day.show(stateOf(day.number, scene));
    const { classList } = this.element;
    classList.toggle('is-told', scene.isTold);
    classList.toggle('is-asking', scene.isAsking);
    classList.toggle('is-pressed', scene.isPressed);
    classList.toggle('is-torn', scene.isTorn);
    classList.toggle('is-deleted', scene.isDeleted);
  }

  /** The middle of a day, in pixels from the corner of the calendar. */
  middleOf(day: number): { x: number; y: number } {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = this.days[day - 1].element;
    return { x: offsetLeft + offsetWidth / 2, y: offsetTop + offsetHeight / 2 };
  }
}
