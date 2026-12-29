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

  test(`${path} has the same bar as the front page`, async ({ page, isMobile }) => {
    // On a phone, the front page has a large button instead of the small one.
    const parts = isMobile ? '.logo, .nav-menu' : '.nav-links > *, .logo, .github, .nav-install';
    const readBar = () =>
      page.locator(parts).evaluateAll((links) =>
        links.map((link) => {
          const { x, y, width } = link.getBoundingClientRect();
          return [link.textContent, Math.round(x), Math.round(y), Math.round(width)];
        }),
      );
    await page.goto('/');
    const bar = await readBar();
    await page.goto(path);
    expect(await readBar()).toEqual(bar);
  });

  test(`${path} ends with the same footer as the front page`, async ({ page }) => {
    const readFooter = () => page.locator('#footer').innerText();
    await page.goto('/');
    const footer = await readFooter();
    await page.goto(path);
    expect(await readFooter()).toBe(footer);
  });

  test(`${path} leads to answers in the docs`, async ({ page, isMobile }) => {
    for (const [name, id] of [
      ['Safety', '#never'],
      ['How it works', '#first-clean'],
    ]) {
      await page.goto(path);
      if (isMobile) await page.locator('.nav-menu summary').click();
      const links = page.locator(isMobile ? '.menu a' : '.nav-links a');
      await links.filter({ hasText: name }).first().click();
      await expect(page).toHaveURL(new RegExp(`/docs/${id}$`));
      await expect(page.locator(`${id} p`).first()).toBeInViewport();
    }
  });

  test(`${path} leads back to its top`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.to-top')).toBeHidden();
    await page.evaluate(() => scrollTo({ top: 1500, behavior: 'instant' }));
    await page.locator('.to-top').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });
}

test('the first screen leads to both pages', async ({ page }) => {
  for (const [name, title] of [
    ['Docs', 'Five short answers'],
    ['What’s new', 'What’s new,'],
  ]) {
    await page.goto('/');
    const href = await page.locator('.top a', { hasText: name }).first().getAttribute('href');
    await page.goto(href!);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
  }
});

test('every question leads to its answer', async ({ page, isMobile }) => {
  await page.goto('/docs/');
  const questions = page.locator('.question');
  await expect(questions).toHaveCount(5);
  await expect(page.locator('.question.is-open')).toHaveCount(isMobile ? 0 : 1);
  for (const question of await questions.all()) {
    await question.click();
    await expect(question).toHaveClass(/is-open/);
    await expect(page.locator('.question.is-open')).toHaveCount(1);
    const answer = page.locator((await question.getAttribute('href'))!);
    await expect(answer.locator('p').first()).toBeInViewport();
  }
  if (!isMobile) return;
  await questions.last().click();
  await expect(page.locator('.question.is-open')).toHaveCount(0);
  await expect(page.locator('#never p').first()).toBeHidden();
});

test('examples and commands are copied as they are typed', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium lets a test read the clipboard');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/docs/#rules');
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await page.locator('#rules .copy-icon').first().click();
  await expect.poll(copied).toBe('[[entry]]\npath = "~/dev/my-app"\nprotect = true\n');
  await page.locator('#commands .copy-icon').nth(1).click();
  await expect.poll(copied).toBe('purgd explain ');
});

test('a version shows as many changes as it says', async ({ page }) => {
  await page.goto('/whats-new/');
  for (const version of await page.locator('.version').all()) {
    const summary = version.locator('summary');
    await summary.click();
    const changes = version.locator('.changes li');
    await expect(changes.first()).toBeVisible();
    await expect(page.locator('.version details[open]')).toHaveCount(1);
    await expect(version.locator('.highlights')).toBeHidden();
    await expect(summary).toHaveText(`All ${await changes.count()} changes`);
  }
});

test('the clicked line stays in place while the list above it closes', async ({ page }) => {
  await page.goto('/whats-new/');
  const [first, second] = await page.locator('.version summary').all();
  await first.click();
  await page.waitForTimeout(800);
  await second.scrollIntoViewIfNeeded();
  const { y } = (await second.boundingBox())!;
  await second.click();
  await expect(page.locator('.version details').nth(0)).not.toHaveAttribute('open');
  await page.waitForTimeout(800);
  expect(Math.abs((await second.boundingBox())!.y - y)).toBeLessThan(3);
});

test('the install command stands on one line', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/docs/');
  const command = page.locator('#install code').first();
  const [height, hidden] = await command.evaluate((code) => [
    code.clientHeight,
    code.scrollWidth - code.clientWidth,
  ]);
  expect(height).toBeLessThan(60);
  expect(hidden).toBe(0);
});
