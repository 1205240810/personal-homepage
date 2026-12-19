// Playwright CLI entry point. See docs/design/folio-art.md.
// oxlint-disable-next-line no-unused-vars -- CLI runs this file as an expression.
async function folio(page) {
  const site = new URL(page.url());
  if (!['localhost', '127.0.0.1', '[::1]'].includes(site.hostname))
    throw Error('Open a local preview first');
  const target = 'https://tscjj.com/sunny/';
  const result = [];
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    const mobile = width < 900;
    const ctx = await page
      .context()
      .browser()
      .newContext({
        viewport: { width, height },
        hasTouch: mobile,
        isMobile: mobile,
        deviceScaleFactor: mobile ? 2 : 1,
        reducedMotion: mobile ? 'reduce' : 'no-preference',
      });
    const p = await ctx.newPage();
    const issues = [];
    const requested = new Set();
    p.on('request', (request) => requested.add(request.url()));
    const check = (ok, reason) => {
      if (!ok) throw Error(width + 'px — ' + reason);
    };
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => issues.push(e.message));
    p.on('console', (message) => {
      if (message.type() === 'error') issues.push(message.text());
    });
    p.on('response', (r) => {
      if (r.status() >= 400) issues.push(r.status() + ' ' + r.url());
    });
    const l = (selector) => p.locator(selector);
    const tap = (selector) =>
      mobile ? l(selector).tap() : l(selector).click();
    const shot = async (name) => {
      check(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + ' overflow',
      );
      await p.screenshot({
        path: 'output/playwright/folio/' + width + '-' + name + '.png',
        scale: 'css',
        animations: 'disabled',
      });
    };
    const checkTheme = async (label) => {
      const theme = l('.site-theme .theme-choice:visible strong');
      check((await theme.innerText()) === label, 'wrong theme label');
      const box = await theme.boundingBox();
      check(box && box.width > 10 && box.height > 10, 'theme label hidden');
    };
    try {
      await p.goto(site.origin);
      // Narrow layouts hide the two decorative film stills. Hidden lazy
      // images never start decoding, so verify the rendered art separately.
      await l('.folio img:visible').evaluateAll((art) =>
        Promise.all(art.map((img) => img.decode())),
      );
      check(
        await p.evaluate(() =>
          performance
            .getEntriesByType('resource')
            .every(
              (r) =>
                !/\/media\/films\/|\/api\/discover|\/art\/disassembly\.webp/.test(
                  r.name,
                ),
            ),
        ),
        'unexpected preload of player, search or error artwork',
      );
      // WebKit can set currentSrc on a hidden lazy image without fetching it.
      // Check the requests made by this page, including after scrolling.
      if (width <= 1000) {
        const stills = l('.film-stills img');
        const urls = await stills.evaluateAll((images) =>
          images.map((img) => img.src),
        );
        await l('.folio-film').scrollIntoViewIfNeeded();
        await p.waitForLoadState('networkidle');
        check(
          !(await l('.film-stills:visible').count()) &&
            urls.every((url) => !requested.has(url)),
          'hidden film stills fetched on a narrow screen',
        );
        await p.evaluate(() =>
          window.scrollTo({ top: 0, behavior: 'instant' }),
        );
      }
      check((await l('.folio-samples a').count()) === 3, 'missing work');
      check(
        (await l('.sunny-link').getAttribute('href')) === target,
        'home shortcut',
      );
      check((await l('.drawing-stage img').count()) === 0, 'eager gallery');
      await checkTheme('白色');
      await shot('home');
      await tap('.site-theme');
      await l('html[data-theme=tech]').waitFor();
      await checkTheme('黑色');
      await p.reload();
      await checkTheme('黑色');
      const sky = l('.folio-figure .guardian-sun');
      const hasOrbit = () =>
        sky.evaluate(
          (sun) => getComputedStyle(sun, '::before').content !== 'none',
        );
      check(await hasOrbit(), 'night sky missing after reload');
      await l('.folio-figure img').evaluate((img) => img.decode());
      await shot('dark');
      await tap('.folio-figure');
      const drawing = l('.drawing-stage img');
      await drawing.evaluate((img) => img.decode());
      await tap('[aria-label="放大细节"]');
      await p.waitForFunction(() => {
        const stage = document
          .querySelector('.drawing-stage')
          .getBoundingClientRect();
        const art = document
          .querySelector('.drawing-stage img')
          .getBoundingClientRect();
        return (
          (art.width > stage.width || art.height > stage.height) &&
          [
            [0.18, 0.6],
            [0.36, 0.43],
          ].every(([x, y]) => {
            const px = art.x + art.width * x,
              py = art.y + art.height * y;
            return (
              px > stage.left &&
              px < stage.right &&
              py > stage.top &&
              py < stage.bottom
            );
          })
        );
      });
      await shot('zoom');
      const stage = l('.drawing-stage');
      const initial = await stage.evaluate((el) => el.scrollLeft);
      await p.keyboard.press('ArrowRight');
      await p.waitForFunction(
        (x) => document.querySelector('.drawing-stage').scrollLeft > x,
        initial,
      );
      await tap('[aria-label="还原尺寸"]');
      await p.keyboard.press('ArrowLeft');
      await l('.drawing-heading h2')
        .filter({ hasText: '雪线勘探员' })
        .waitFor();
      await tap('[aria-label="下一幅机甲画"]');
      await l('.drawing-heading h2')
        .filter({ hasText: '山脊上的相遇' })
        .waitFor();
      await p.keyboard.press('ArrowRight');
      await l('.drawing-heading h2')
        .filter({ hasText: '机甲头部拆解图' })
        .waitFor();
      await p.keyboard.press('Escape');
      await l('.folio-gallery').waitFor({ state: 'hidden' });
      for (const [id, destination] of [
        ['album', '.demo-album'],
        ['lab', '.demo-network'],
        ['arcade', '.arcade-tools'],
      ]) {
        await tap('[aria-labelledby="pick-' + id + '"]');
        await l(destination).waitFor();
        check(
          (await l('html').getAttribute('data-theme')) === 'tech',
          'lost theme',
        );
        if (id !== 'arcade') {
          await p.goBack();
          await l('.folio').waitFor();
        }
      }
      check(
        (await l('.sunny-link').getAttribute('href')) === target,
        'game shortcut',
      );
      await checkTheme('黑色');
      await shot('games');
      await p.getByRole('searchbox').fill('suuny');
      await l('.arcade-open[href="' + target + '"]').waitFor();
      await l('.arcade-grid img').evaluate((img) => img.decode());
      await shot('sunny');
      check((await l('.arcade-grid li').count()) === 1, 'search');
      await tap('.site-theme');
      await checkTheme('白色');
      await p.goto(site.origin);
      await checkTheme('白色');
      check(!(await hasOrbit()), 'night sky visible in light theme');
      check(!issues.length, issues.join(', '));
      result.push(width);
    } finally {
      await ctx.close();
    }
  }
  return result;
}
