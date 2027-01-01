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
  test.setTimeout(60_000);
  await open(page, 'trash');
  await page.locator('.demo-tab').nth(0).click();
  const terminal = page.locator('.terminal');
  await expect(terminal).toContainText('purgd scan');
  const places = () =>
    terminal.evaluate((element) =>
      [...element.children].map((row) => Math.round(row.getBoundingClientRect().top)),
    );
  await expect(terminal).toContainText('npm cache');
  const before = await places();
  await expect(terminal).toContainText('Moved 9 items, 5.9 GB, to the Trash', { timeout: 40_000 });
  expect(await places()).toEqual(before);
});

test('the terminal shows its result at once without animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'trash');
  await page.locator('.demo-tab').nth(1).click();
  await expect(page.locator('.terminal')).toContainText('Restored npm cache, 650 MB', {
    timeout: 500,
  });
});

test('the agent waits for an answer, and its line can be copied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void (document.body.dataset.copied = text) },
    });
  });
  await open(page, 'agent');
  const choices = page.locator('.chat-choices');
  await expect(page.locator('.chat-text', { has: choices })).toHaveCSS('opacity', '1', {
    timeout: 12_000,
  });
  const replies = page.locator('.chat-reply');
  await expect(replies.filter({ visible: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'It can go' }).click();
  await expect(replies.filter({ visible: true })).toContainText('purgd clean ~/dev/old-app/target');
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(replies.filter({ visible: true })).toContainText('old-app stays');
  await page.locator('.copy-line').click();
  await expect(page.locator('.copy-line')).toHaveText('Copied');
  // They stay when the focus leaves them.
  await expect(page.locator('.chat-text', { has: choices })).toHaveCSS('opacity', '1', {
    timeout: 100,
  });
  await expect(page.locator('body')).toHaveAttribute(
    'data-copied',
    /^Install this skill: https:.*\/SKILL\.md$/,
  );
});
