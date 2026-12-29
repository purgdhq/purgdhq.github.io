import { expect, test } from './site';

for (const path of ['/docs/', '/whats-new/']) {
  test(`${path} glides back to its top`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.to-top')).toBeHidden();
    await page.evaluate(() => scrollTo({ top: 1500, behavior: 'instant' }));
    await expect(page.locator('.to-top')).toBeVisible();
    const steps = await page.evaluate(async () => {
      const places = new Set<number>();
      // Without focus, as on an iPhone.
      document.querySelector<HTMLElement>('.to-top')!.click();
      for (const end = performance.now() + 1500; performance.now() < end && scrollY > 0;) {
        await new Promise(requestAnimationFrame);
        places.add(scrollY);
      }
      return [...places];
    });
    expect(steps.at(-1)).toBe(0);
    expect(steps.length).toBeGreaterThan(5);
  });
}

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

test('every link on the site leads to something', async ({ page }) => {
  const missing: string[] = [];
  for (const path of ['/', '/docs/', '/whats-new/']) {
    await page.goto(path);
    const links = await page
      .locator('a[href^="/"], a[href^="#"]')
      .evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href));
    for (const link of new Set(links)) {
      const { pathname, hash } = new URL(link);
      const html = await (await page.request.get(pathname)).text();
      if (hash && !html.includes(`id="${hash.slice(1)}"`)) missing.push(`${path} to ${link}`);
    }
  }
  expect(missing).toEqual([]);
});
