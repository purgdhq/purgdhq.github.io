import { expect, open, SCREENS, test } from './site';

const SIZES = [
  [360, 560],
  [402, 702],
  [640, 400],
  [667, 375],
  [700, 600],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1280, 640],
  [1920, 1080],
];

test.describe('words', () => {
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'once is enough',
  );
  test.use({ reducedMotion: 'reduce' });

  for (const [width, height] of SIZES) {
    test(`fit in a window of ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const name of SCREENS) {
        await open(page, name);
        expect(await page.evaluate(findProblems, name), name).toEqual([]);
      }
    });
  }
});

/** Runs in the page: words of one screen that are cut off, or lie over other words. */
function findProblems(name: string): string[] {
  const screen = document.getElementById(name)!;
  /** These cut or cover words on purpose, or show them over each other. */
  const ignored = '.terminal, .submenu, .menu, .card, .step, .swept, .demo-key, .slot';
  const words: { text: string; parent: Element; box: DOMRect }[] = [];
  const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement!;
    const text = node.textContent!.trim();
    if (!text || parent.closest(ignored)) continue;
    if (!parent.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) if (box.width > 2) words.push({ text, parent, box });
  }

  const isCut = ({ parent, box }: (typeof words)[number]) => {
    if (box.left < -1 || box.right > innerWidth + 1) return true;
    for (let e: Element | null = parent; e && e !== screen; e = e.parentElement) {
      const { left, right } = e.getBoundingClientRect();
      const clips = getComputedStyle(e).overflowX !== 'visible';
      if (clips && (box.left < left - 1 || box.right > right + 1)) return true;
    }
    return false;
  };
  const overlap = (a: (typeof words)[number], b: (typeof words)[number]) =>
    !(a.parent.closest('.title') && b.parent.closest('.title')) &&
    a.box.left < b.box.right - 1 &&
    b.box.left < a.box.right - 1 &&
    a.box.top < b.box.bottom - 5 &&
    b.box.top < a.box.bottom - 5;

  const problems = words.filter(isCut).map(({ text }) => `cut off: ${text}`);
  words.forEach((a, i) => {
    for (const b of words.slice(i + 1)) {
      if (overlap(a, b)) problems.push(`over each other: ${a.text} / ${b.text}`);
    }
  });
  return problems.length || words.length ? problems : ['no words found'];
}
