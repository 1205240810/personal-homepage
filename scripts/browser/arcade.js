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
      await p.goto(gameRoom + '#online');
      await ready();
      await count(11);
      const art = {
        blackjack: ['astrolabe', 'equinox'],
        yahtzee: ['regatta'],
        stud: ['nightingale', 'opera'],
        sudoku: ['seasons'],
      };
      for (const [id, names] of Object.entries(art)) {
        await p.goto(site.origin + '/games/' + id);
        const urls = names
          .map((name) => '/art/arcade/atlas/' + name + '.webp')
          .sort();
        const hints = await p
          .locator(
            'head link[rel="preload"][as="image"][href*="/art/arcade/atlas/"]',
          )
          .evaluateAll((els) =>
            els.map((el) => el.getAttribute('href')).sort(),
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
      }
      check(errors.length === 0, errors.join(', '));
      results.push(width);
    } finally {
      await ctx.close();
    }
  }
  return results;
}
