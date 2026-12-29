import { expect, open, test } from './site';

const COMMAND = 'curl -fsSL https://raw.githubusercontent.com/purgdhq/purgd/main/install.sh | sh';

test('the button copies the install command', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void (document.body.dataset.copied = text) },
    });
  });
  await open(page, 'install');
  const button = page.locator('.command button');
  await button.click();
  await expect(button).toHaveText('Copied');
  await expect(page.locator('body')).toHaveAttribute('data-copied', COMMAND);
});

test('nothing moves while the terminal plays', async ({ page }) => {
  await open(page, 'trash');
  await page.locator('.demo-tab').nth(1).click();
  const terminal = page.locator('.terminal');
  await expect(terminal).toContainText('purgd clean');
  const places = () =>
    terminal.evaluate((element) =>
      [...element.children].map((row) => Math.round(row.getBoundingClientRect().top)),
    );
  await expect(terminal).toContainText('Telegram media');
  const before = await places();
  await expect(terminal).toContainText('Moved 6.0 GB, 16 items, to the Trash', { timeout: 20_000 });
  expect(await places()).toEqual(before);
});

test('the terminal shows its result at once without animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'trash');
  await page.locator('.demo-tab').nth(2).click();
  await expect(page.locator('.terminal')).toContainText('Restored 1.1 GB, 1 item', {
    timeout: 500,
  });
});
