import { type Item, needsLook } from '../../data/items';

function textElement(tag: string, text: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

/** Shows what purgd says about an item. */
export class Card {
  constructor(private readonly element: HTMLElement) {}

  open(item: Item): void {
    const { element } = this;
    element.querySelector('.card-name')!.textContent = item.name;
    element.querySelector('.card-verdict')!.textContent = item.verdict;
    const lines = item.facts.flatMap(([question, answer]) => [
      textElement('dt', question),
      textElement('dd', answer),
    ]);
    element.querySelector('dl')!.replaceChildren(...lines);
    element.classList.toggle('is-amber', needsLook(item));
    element.classList.add('is-open');
  }

  close(): void {
    this.element.classList.remove('is-open');
  }
}
