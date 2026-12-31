import { test as base, expect, type Page } from '@playwright/test';

export { expect };

export const SCREENS = [
  'home',
  'names',
  'verdicts',
  'how',
  'trash',
  'agent',
  'safety',
  'install',
  'footer',
] as const;
export type ScreenName = (typeof SCREENS)[number];

/** Every test also fails when the page has an error. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', ({ message }) => errors.push(message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

/** Waits until the page has stood still for longer than it pauses before it settles. */
const waitForRest = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let y = scrollY;
        let since = performance.now();
        const look = () => {
          if (scrollY !== y) {
            y = scrollY;
            since = performance.now();
          }
          if (performance.now() - since > 400) resolve();
          else requestAnimationFrame(look);
        };
        look();
      }),
  );

/** The page rests, and this screen fills the window from top to bottom. */
export async function expectScreen(page: Page, name: ScreenName): Promise<void> {
  await waitForRest(page);
  const shown = await page.evaluate(() =>
    [3, innerHeight - 3].map(
      (y) =>
        // The bar lies over the screens.
        document
          .elementsFromPoint(innerWidth / 2, y)
          .find((element) => element.closest('.screen'))
          ?.closest('.screen')?.id,
    ),
  );
  expect(shown).toEqual([name, name]);
}

export async function open(page: Page, name: ScreenName = 'home'): Promise<void> {
  await page.goto(name === 'home' ? '/' : `/#${name}`);
  await expectScreen(page, name);
}
