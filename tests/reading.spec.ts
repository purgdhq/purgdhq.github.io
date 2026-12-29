import { expect, test } from './site';

for (const path of ['/docs/', '/whats-new/']) {
  test(`${path} fits the window`, async ({ page }) => {
    await page.goto(path);
    for (const width of [360, 402, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const tooWide = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(tooWide, `at ${width}`).toBe(0);
    }
  });

  test(`${path} leads to the install screen`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('link', { name: 'Install', exact: true }).click();
    await expect(page.locator('#install .command')).toBeInViewport();
  });
}

test('the first screen leads to both pages', async ({ page }) => {
  for (const [name, title] of [
    ['Docs', 'Five short answers'],
    ['What’s new', 'What’s new,'],
  ]) {
    await page.goto('/');
    const href = await page.locator('#home a', { hasText: name }).first().getAttribute('href');
    await page.goto(href!);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
  }
});

test('every question leads to its answer', async ({ page }) => {
  await page.goto('/docs/');
  const questions = page.locator('.question');
  await expect(questions).toHaveCount(5);
  for (const question of await questions.all()) {
    const id = (await question.getAttribute('href'))!;
    await expect(page.locator(id).getByRole('heading')).toHaveText(
      await question.locator('.name').innerText(),
    );
  }
  await questions.nth(3).click();
  await expect(questions.nth(3)).toHaveClass(/is-open/);
  await expect(page.locator('#rules h2')).toBeInViewport();
});

test('a version shows as many changes as it says', async ({ page }) => {
  await page.goto('/whats-new/');
  for (const version of await page.locator('.version').all()) {
    const summary = version.locator('summary');
    await summary.click();
    const changes = version.locator('.changes li');
    await expect(changes.first()).toBeVisible();
    await expect(summary).toHaveText(`All ${await changes.count()} changes`);
  }
});
