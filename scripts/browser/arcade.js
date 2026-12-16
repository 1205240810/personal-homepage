// Local production preview. See docs/GAMES-BROWSER.md.
// oxlint-disable-next-line no-unused-vars -- Playwright CLI evaluates this function.
async function arcade(page) {
  const site = new URL(page.url());
  if (!['localhost', '127.0.0.1', '[::1]'].includes(site.hostname))
    throw Error('Open a local preview first');
  const results = [];
  for (const width of [390, 1280]) {
    const mobile = width < 640;
    const ctx = await page
      .context()
      .browser()
      .newContext({
        viewport: { width, height: mobile ? 844 : 900 },
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: mobile ? 3 : 1,
      });
    try {
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      const check = (ok, why) => {
        if (!ok) throw Error(width + 'px ' + why);
      };
      const press = (el) => (mobile ? el.tap() : el.click());
      const count = (n) =>
        p.waitForFunction(
          (n) => document.querySelectorAll('a.arcade-open').length === n,
          n,
        );
      const ready = () =>
        p.waitForFunction(() => history.state?.arcadeFilters === location.href);
      const gameRoom = site.origin + '/games?from=explore';
      const modes = p.locator('.arcade-modes a');
      const search = p.getByRole('searchbox');
      const oldRequests = [];
      // Slow down a stale directory response so it can overlap the next game.
      await p.route('**/games?**', async (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.has('_rsc')) {
          oldRequests.push(url.search);
          await new Promise((done) => setTimeout(done, 700));
        }
        await route.continue().catch(() => {});
      });
      await p.goto(gameRoom);
      await ready();
      await count(28);
      const firstImage = p.locator('.arcade-picture img').first();
      await firstImage.evaluate((image) => image.decode());
      if (mobile)
        check(
          await firstImage.evaluate((img) =>
            img.currentSrc.endsWith('-sm.webp'),
          ),
          'list fetched full-size print on phone',
        );
      await search.fill('suuny');
      await count(1);
      check(
        (await p.locator('a.arcade-open').getAttribute('href')) ===
          'https://tscjj.com/sunny/',
        'Sunny alias',
      );
      await search.fill('');
      await count(28);
      await press(modes.nth(1));
      await count(11);
      await press(modes.nth(2));
      await count(9);
      if (mobile) await p.reload();
      else {
        await press(p.locator('a.arcade-open').first());
        await p.locator('.game-rules-trigger').waitFor();
        await p.goBack();
      }
      await ready();
      await count(9);
      await p.goBack();
      await count(11);
      await p.goForward();
      await count(9);
      await p.goBack();
      await count(11);
      await p.goBack();
      await count(28);
      await search.fill('商队委托');
      await count(1);
      await press(p.locator('.arcade-shuffle'));
      await p.waitForURL(site.origin + '/games/expedition?from=explore');
      await p.locator('.game-rules-trigger').waitFor();
      check(
        !oldRequests.length,
        'unexpected filter fetch ' + oldRequests.join(', '),
      );
      await p.goBack();
      await ready();
      await count(1);
      check(
        (await search.inputValue()) === '商队委托',
        'lost search after Back',
      );
      await press(p.locator('a.arcade-open'));
      await p.locator('.game-rules-trigger').waitFor();
      await press(p.locator('.games-breadcrumb'));
      await ready();
      await count(1);
      check(
        (await search.inputValue()) === '商队委托',
        'lost search on return',
      );
      const historyButton = p.locator('.room-history');
      await press(historyButton);
      const historyLink = p.locator(
        '.room-recent a[href="/games/expedition?from=explore"]',
      );
      await historyLink.waitFor();
      if (mobile) await press(p.locator('.room-recent button'));
      else await p.keyboard.press('Escape');
      await historyLink.waitFor({ state: 'hidden' });
      await p.waitForFunction(() =>
        document.activeElement?.matches('.room-history'),
      );
      await count(1);
      await p.goto(gameRoom + '#online');
      await ready();
      await count(11);
      await p.goto(gameRoom);
      await ready();
      await count(28);
      const lastCard = p.locator('a.arcade-open').last();
      await lastCard.scrollIntoViewIfNeeded();
      const before = await p.evaluate(() => ({
        top: scrollY,
        canRestore: !!window.navigation?.currentEntry,
      }));
      const lastGame = await lastCard.getAttribute('href');
      await press(lastCard);
      await p.waitForURL(site.origin + lastGame);
      const back = p.locator('.games-breadcrumb');
      await p.waitForFunction(
        (url) => document.querySelector('.games-breadcrumb')?.href === url,
        gameRoom,
      );
      await press(back);
      await p.waitForURL(gameRoom);
      await ready();
      if (before.canRestore) {
        await p.waitForFunction((y) => Math.abs(scrollY - y) <= 2, before.top);
        check(before.top > 0, 'last card should require scrolling');
      }
      const filters = p.locator('.arcade-filters');
      if (mobile) {
        const position = await filters.boundingBox();
        check(position && Math.abs(position.y) <= 1, 'lost mobile categories');
      }
      await press(filters.getByRole('button', { name: /模拟/ }));
      await count(3);
      const first = p.locator('a.arcade-open').first();
      await p.waitForFunction(() => {
        const link = document
          .querySelector('a.arcade-open')
          .getBoundingClientRect();
        return link.top >= 0 && link.bottom <= innerHeight;
      });
      check(
        (await first.getAttribute('href')) === '/games/life?from=explore',
        'first simulation after switching category',
      );
      if (mobile) {
        const position = await filters.boundingBox();
        const title = await first.boundingBox();
        check(
          position && title && title.y >= position.y + position.height,
          'category bar overlaps first title',
        );
      }
      const variant = mobile ? 'web/' : '';
      const art = {
        blackjack: ['web/astrolabe', variant + 'equinox'],
        yahtzee: ['web/regatta-0'],
        stud: ['web/nightingale', variant + 'opera'],
        sudoku: ['web/seasons-0'],
        'holdem-lab': [variant + 'liner'],
        hanami: ['hanami'],
        bazaar: ['bazaar'],
      };
      for (const [id, names] of Object.entries(art)) {
        await p.goto(site.origin + '/games/' + id);
        const urls = names
          .map((name) => '/art/arcade/atlas/' + name + '.webp')
          .sort();
        await p.locator('.game-rules-trigger').waitFor();
        const hints = await p
          .locator(
            'head link[rel="preload"][as="image"][href*="/art/arcade/atlas/"]',
          )
          .evaluateAll((els) =>
            els
              .filter((el) => !el.media || matchMedia(el.media).matches)
              .map((el) => el.getAttribute('href'))
              .sort(),
          );
        check(
          JSON.stringify(hints) === JSON.stringify(urls),
          id + ' initial images ' + hints.join(', '),
        );
        await p.waitForFunction(
          (paths) =>
            paths.every((path) =>
              performance
                .getEntriesByType('resource')
                .some((e) => e.name.endsWith(path)),
            ),
          urls,
        );
        const images = await p.evaluate(
          async (paths) =>
            Promise.all(
              paths.map(async (path) => {
                const entries = performance.getEntriesByName(
                  location.origin + path,
                  'resource',
                );
                const image = new Image();
                image.src = path;
                await image.decode();
                return (
                  entries.length === 1 &&
                  entries[0].initiatorType === 'link' &&
                  image.naturalWidth > 0
                );
              }),
            ),
          urls,
        );
        check(images.every(Boolean), id + ' missing or duplicate image');
        const unwanted = await p.evaluate(
          (paths) =>
            performance
              .getEntriesByType('resource')
              .map((entry) => new URL(entry.name).pathname)
              .filter(
                (path) =>
                  /\/atlas\/(web\/)?(equinox|opera|liner|regatta(-\d+)?|seasons(-\d+)?)\.webp$/.test(
                    path,
                  ) && !paths.includes(path),
              ),
          urls,
        );
        check(
          !unwanted.length,
          id + ' unused size or scene ' + unwanted.join(', '),
        );
      }
      if (mobile) {
        await p.setViewportSize({ width: 320, height: 740 });
        await p.goto(site.origin + '/games/yahtzee');
        const practice = p.getByRole('button', {
          name: '留骰练习',
          exact: true,
        });
        await press(practice);
        const school = p.locator('.yd-practice[open]');
        await school.waitFor();
        check(
          await school.evaluate(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              el.contains(document.activeElement),
          ),
          '320px practice dialog overflows or lacks focus',
        );
        await press(school.getByRole('button', { name: '返回对局' }));
        await school.waitFor({ state: 'hidden' });
        check(
          await practice.evaluate((el) => el === document.activeElement),
          '320px practice did not restore focus',
        );
        await p.setViewportSize({ width: 844, height: 390 });
      }
      // Recent games arrive after hydration. Simulate a storage change in another tab.
      await p.goto(gameRoom);
      await ready();
      await historyButton.waitFor();
      await p.evaluate(() => document.fonts.ready);
      const sunnyLink = p.locator('.arcade-tools .sunny-link');
      const sunnyBefore = await sunnyLink.boundingBox();
      await p.evaluate(() => {
        const key = 'tscjj:games:recent:v1';
        localStorage.removeItem(key);
        window.dispatchEvent(new StorageEvent('storage', { key }));
      });
      await historyButton.waitFor({ state: 'detached' });
      const sunnyAfter = await sunnyLink.boundingBox();
      check(
        sunnyBefore &&
          sunnyAfter &&
          Math.abs(sunnyBefore.x - sunnyAfter.x) < 1 &&
          Math.abs(sunnyBefore.y - sunnyAfter.y) < 1,
        'recent games moved sunny link',
      );
      check(errors.length === 0, errors.join(', '));
      results.push(width);
    } finally {
      await ctx.close();
    }
  }
  return results;
}
