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
    const button = version.locator('.all-changes');
    await button.click();
    const changes = version.locator('.changes li');
    await expect(changes.first()).toBeVisible();
    await expect(page.locator('.version.is-open')).toHaveCount(1);
    await expect(version.locator('.highlights')).toBeHidden();
    await expect(button).toHaveText(`All ${await changes.count()} changes`);
  }
});

for (const [path, line] of [
  ['/whats-new/', '.all-changes'],
  ['/docs/', '.question'],
]) {
  test(`a clicked line on ${path} stands still while lists open and close`, async ({
    page,
    isMobile,
  }) => {
    test.skip(path === '/docs/' && !isMobile, 'beside each other the questions are links');
    await page.goto(path);
    // The first is too close to the top of the page to stand still.
    for (const nth of [0, 1, 1]) {
      const { moved, scrolls } = await page.evaluate(
        async ([selector, i]) => {
          const element = document.querySelectorAll<HTMLElement>(selector)[i];
          const topOf = () => element.getBoundingClientRect().top;
          // With room to scroll, and to show what opens.
          scrollBy({ top: topOf() - 200, behavior: 'instant' });
          const top = topOf();
          let moved = 0;
          const places = new Set([scrollY]);
          element.click();
          for (const end = performance.now() + 900; performance.now() < end;) {
            await new Promise(requestAnimationFrame);
            // After everything else that this frame does.
            await new Promise((resolve) => setTimeout(resolve));
            moved = Math.max(moved, Math.abs(topOf() - top));
            places.add(scrollY);
          }
          return { moved, scrolls: places.size - 1 };
        },
        [line, nth] as const,
      );
      if (nth === 0) continue;
      expect(moved, `line ${nth}`).toBeLessThan(3);
      // Phones scroll apart from the rest, so scrolling along with every frame shakes the page.
      expect(scrolls, `line ${nth}`).toBeLessThan(2);
    }
  });
}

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

test('the bar stays in place while the next page slides over the old one', async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => {
    addEventListener('pagereveal', ({ viewTransition }) => {
      // Fails when two parts of the page have the same name.
      viewTransition?.ready.then(() => {
        const parts = document.getAnimations().map(({ effect }) => {
          const { target, pseudoElement } = effect as KeyframeEffect;
          return `${pseudoElement} ${getComputedStyle(target!, pseudoElement).transform}`;
        });
        document.documentElement.dataset.parts = parts.join();
      });
    });
  });
  await page.goto('/docs/');
  test.skip(!(await page.evaluate(() => 'PageRevealEvent' in window)), 'It changes at once.');
  if (isMobile) await page.locator('.nav-menu summary').click();
  await page.locator(`${isMobile ? '.menu' : '.nav-links'} [href="/whats-new/"]`).click();
  await expect(page.locator('html')).toHaveAttribute('data-parts', /\(bar\)/);
  await expect(page.locator('html')).toHaveAttribute('data-parts', /-new\(root\) matrix/);
});
