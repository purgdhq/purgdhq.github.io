const REVEAL_LINE = 0.85;

/** The words of a screen rise when they come into view, and again after the screen has been away. */
export function revealOnScroll(): void {
  const chapters = [...document.querySelectorAll<HTMLElement>('.chapter')].map((element) => ({
    element,
    title: element.querySelector<HTMLElement>('.title')!,
  }));
  const update = () => {
    for (const { element, title } of chapters) {
      if (title.getBoundingClientRect().top < innerHeight * REVEAL_LINE) {
        element.classList.add('is-revealed');
      } else if (element.getBoundingClientRect().top >= innerHeight) {
        element.classList.remove('is-revealed');
      }
    }
  };
  for (const { element } of chapters) element.classList.add('reveals');
  update();
  addEventListener('scroll', update, { passive: true });
}
