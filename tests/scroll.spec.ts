import { expect, expectScreen, open, SCREENS, test, type ScreenName } from './site';

for (const name of SCREENS) {
  test(`a link to ${name} opens it`, ({ page }) => open(page, name));
}

test('back, forward and reload show the same screen again', async ({ page }) => {
  await open(page);
  await page
    .locator('a[href="#safety"]')
    .first()
    .evaluate((link: HTMLElement) => link.click());
  await expectScreen(page, 'safety');
  await page.goBack();
  await expectScreen(page, 'home');
  await page.goForward();
  await expectScreen(page, 'safety');
  await page.reload();
  await expectScreen(page, 'safety');
});

test('the screen stays when the window changes', async ({ page }) => {
  await open(page, 'safety');
  for (const [width, height] of [
    [900, 1200],
    [1440, 900],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expectScreen(page, 'safety');
  }
});

test.describe('with keys and a wheel', () => {
  test.skip(({ isMobile }) => isMobile, 'phones have neither');

  test('each key moves one screen', async ({ page }) => {
    await open(page);
    const presses: [key: string, name: ScreenName][] = [
      ['Space', 'names'],
      ['PageDown', 'verdicts'],
      ['ArrowDown', 'how'],
      ['ArrowUp', 'verdicts'],
      ['Shift+Space', 'names'],
      ['End', 'footer'],
      ['PageUp', 'install'],
      ['Home', 'home'],
    ];
    for (const [key, name] of presses) {
      await page.keyboard.press(key);
      await expectScreen(page, name);
    }
  });

  test('Tab only stops at things in view', async ({ page }) => {
    await open(page);
    // Past the bar, which is always in view.
    await page.locator('.github').focus();
    const stops: string[] = [];
    for (;;) {
      await page.keyboard.press('Tab');
      const screen = await page.evaluate(
        () => document.activeElement?.closest('.screen')?.id as ScreenName | undefined,
      );
      if (!screen) break;
      if (screen !== stops.at(-1)) await expectScreen(page, screen);
      stops.push(screen);
    }
    expect([...new Set(stops)]).toEqual([
      'home',
      'verdicts',
      'trash',
      'agent',
      'safety',
      'install',
      'footer',
    ]);
  });

  test('one long push on a touchpad moves one screen', async ({ page }) => {
    await open(page);
    // From inside the page: a slow test runner would leave pauses, which make several pushes.
    await page.evaluate(async () => {
      for (let deltaY = 60; deltaY > 1; deltaY *= 0.94) {
        const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
        document.body.dispatchEvent(event);
        await new Promise(requestAnimationFrame);
      }
    });
    await expectScreen(page, 'names');
  });

  test('turning the wheel back while the page moves goes back', async ({ page }) => {
    await open(page);
    await page.mouse.move(700, 300);
    await page.mouse.wheel(0, 120);
    await expectScreen(page, 'names');
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(() => scrollY > innerHeight * 1.2);
    await page.mouse.wheel(0, -120);
    await expectScreen(page, 'names');
  });
});

test.describe('with a finger', () => {
  test.skip(({ isMobile }) => !isMobile, 'only phones');

  test('each swipe moves one screen', async ({ page }) => {
    await open(page);
    const session = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y === undefined ? [] : [{ x: 200, y }],
      });
    const swipe = async (from: number, to: number) => {
      await touch('touchStart', from);
      for (let i = 1; i <= 6; i++) await touch('touchMove', from + ((to - from) * i) / 6);
      await touch('touchEnd');
    };
    await swipe(560, 440);
    await expectScreen(page, 'names');
    await swipe(560, 440);
    await expectScreen(page, 'verdicts');
    await swipe(200, 320);
    await expectScreen(page, 'names');
  });
});
