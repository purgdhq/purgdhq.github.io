import { formatSize, type Item, ITEMS, megabytes, needsLook } from '../../data/items';
import { CLEANED_ON, EMPTIED_ON, type Scene } from './story';

const DAYS = 28;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** On a wide window the message and the folder stand in front of these. */
const BEHIND = [25, 26, 27, 28];

const cleaned = ITEMS.filter((item) => !needsLook(item));
export const RETURNED = ITEMS.find(({ name }) => name === 'npm cache')!;
const deleted = cleaned.filter((item) => item !== RETURNED);

const totalSize = (items: Item[]) =>
  `${(items.reduce((sum, item) => sum + megabytes(item), 0) / 1000).toFixed(1)} GB`;

type DayState = 'future' | 'past' | 'trash' | 'cleaned' | 'back' | 'freed';

/** What a day looks like, and what stands on it. */
function describe(day: number, scene: Scene): [state: DayState, note: string] {
  if (day > scene.today) return ['future', ''];
  if (day < CLEANED_ON || !scene.isCleaned) return ['past', ''];
  if (day === CLEANED_ON) return ['cleaned', `${totalSize(cleaned)} cleaned`];
  if (day === scene.backOn && scene.isBack) return ['back', `${formatSize(RETURNED)} back`];
  if (day === EMPTIED_ON && scene.isEmptied) return ['freed', `${totalSize(deleted)} freed`];
  return ['trash', `${totalSize(day <= scene.backOn ? cleaned : deleted)} in Trash`];
}

function textElement(tag: string, className: string, text = ''): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/** Every day on which the npm cache can come back from the Trash is a button. */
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

  show(scene: Scene): void {
    this.element.classList.toggle('is-today', this.number === scene.today);
    const [state, note] = describe(this.number, scene);
    if (note !== this.note.textContent) this.note.textContent = note;
    if (state === this.state) return;
    if (this.state) this.element.classList.remove(`is-${this.state}`);
    this.element.classList.add(`is-${state}`);
    this.state = state;
  }
}

/** A month that shows what lies in the Trash on each day so far. */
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
    for (const day of this.days) day.show(scene);
    const { classList } = this.element;
    classList.toggle('is-told', scene.isTold);
    classList.toggle('is-asking', scene.isAsking);
    classList.toggle('is-pressed', scene.isPressed);
    classList.toggle('is-torn', scene.isEmptied);
    classList.toggle('is-deleted', scene.isDeleted);
  }

  /** The middle of a day, in pixels from the corner of the calendar. */
  middleOf(day: number): { x: number; y: number } {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = this.days[day - 1].element;
    return { x: offsetLeft + offsetWidth / 2, y: offsetTop + offsetHeight / 2 };
  }
}
