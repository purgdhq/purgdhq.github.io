/** How each piece flies off: how far to the side in pixels, and how far it turns in degrees. */
const PIECES = [
  { drift: -46, turn: -26 },
  { drift: -14, turn: 14 },
  { drift: 16, turn: -12 },
  { drift: 50, turn: 28 },
];
const TEETH = 9;

/** The points of the ragged edge between two pieces, from top to bottom. The outer edges are straight. */
function tornEdge(edge: number): string[] {
  const isOuter = edge === 0 || edge === PIECES.length;
  return Array.from({ length: TEETH }, (_, i) => {
    const zigzag = ((i + edge) % 2 ? 2.2 : -2.2) + (((i * 7) % 3) - 1) * 0.7;
    const x = (100 * edge) / PIECES.length + (isOuter ? 0 : zigzag);
    return `${x.toFixed(1)}% ${(100 * i) / (TEETH - 1)}%`;
  });
}

/** Copies of a card, each cut to its own strip, that together look like the card torn up. */
export function tearUp(card: HTMLElement): HTMLElement[] {
  return PIECES.map(({ drift, turn }, i) => {
    const scrap = card.cloneNode(true) as HTMLElement;
    const outline = [...tornEdge(i), ...tornEdge(i + 1).reverse()];
    scrap.classList.add('scrap');
    scrap.style.clipPath = `polygon(${outline.join()})`;
    scrap.style.setProperty('--drift', `${drift}px`);
    scrap.style.setProperty('--turn', `${turn}deg`);
    return scrap;
  });
}
