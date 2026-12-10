// Playwright CLI run-code entry point. Open the local site first.
// Each viewport gets fresh storage. See docs/design/expedition.md.
// oxlint-disable-next-line no-unused-vars -- Playwright invokes this entry point by wrapping the file as an expression.
async function explore(page) {
  const url = new URL(page.url());
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    throw Error('Open a local preview first');
  const base = url.origin,
    result = [],
    out = 'output/playwright/exploration/';
  const ok = (v, s) => {
    if (!v) throw Error(s);
  };
  for (const [width, height, n] of [
    [1440, 900, 'desktop'],
    [390, 844, 'mobile'],
    [320, 640, 'small'],
    [844, 390, 'landscape'],
    [901, 720, 'tablet'],
  ]) {
    const mobile = width < 1000,
      ctx = await page
        .context()
        .browser()
        .newContext({
          viewport: { width, height },
          isMobile: mobile,
          hasTouch: mobile,
          deviceScaleFactor: mobile ? 2 : 1,
          reducedMotion: 'reduce',
        });
    const p = await ctx.newPage(),
      issues = [];
    p.setDefaultTimeout(16000);
    p.on('pageerror', (e) => issues.push(String(e)));
    p.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text().slice(0, 200));
    });
    p.on('response', (r) => {
      if (r.status() >= 400) issues.push(r.status() + ' ' + r.url());
    });
    const l = (s) => p.locator(s),
      tap = async (loc) => (mobile ? loc.tap() : loc.click()),
      click = (s) => tap(l(s)),
      key = (k) => p.keyboard.press(k),
      shot = async (name) => {
        await p.waitForTimeout(220);
        await p.screenshot({
          path: out + n + '-' + name + '.png',
          scale: 'css',
        });
      };
    const ready = async (name) => {
      await l('.exp-location h1').filter({ hasText: name }).waitFor();
      await l('.exp-map:enabled').waitFor();
      await p.waitForTimeout(200);
    };
    const layout = async () => {
      const bad = await p.evaluate(() => {
        const bad = [];
        if (document.documentElement.scrollWidth > innerWidth)
          bad.push('overflow');
        for (const e of document.querySelectorAll(
          '.exp-head button,.exp-head a,.exp-dock button,.waypoint-tag',
        )) {
          const b = e.getBoundingClientRect();
          if (
            b.width &&
            (b.x < -0.5 ||
              b.right > innerWidth + 0.5 ||
              b.bottom > innerHeight + 0.5)
          )
            bad.push([e.innerText, b.x, b.right]);
        }
        return bad;
      });
      ok(!bad.length, 'layout ' + JSON.stringify(bad));
    };
    try {
      await p.goto(base + '/');
      await l('.theme-switcher:visible').first().waitFor();
      await tap(l('.theme-switcher:visible').first());
      await l('html[data-theme=tech] .theme-tech:visible').first().waitFor();
      await p.waitForLoadState('networkidle');
      await tap(l('.theme-switcher:visible').first());
      await l('html[data-theme=default] .theme-default:visible')
        .first()
        .waitFor();
      await tap(l('.theme-switcher:visible').first());
      await p.reload();
      await l('html[data-theme=tech] .theme-tech:visible').first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      await shot('home');
      await p.goto(base + '/explore?scene=hub&via=check#start');
      await ready('环行栈道');
      ok(p.url().endsWith('?via=check#start'), 'consuming scene ' + p.url());
      await layout();
      await shot('hub');
      await click('[aria-label=隐藏场景标记]');
      ok(!(await l('.waypoints').isVisible()), 'hidden');
      await click('[aria-label=显示场景标记]');
      await l('.waypoint:visible').first().waitFor();
      if (await l('.exp-menu').isVisible()) {
        await click('.exp-menu');
        await shot('menu');
        await click('.music-options');
        await l('[data-slot=popover-content]').waitFor();
        await key('Escape');
        await p.waitForTimeout(200);
        if (await l('.exp-menu[aria-expanded=true]').count())
          await click('.exp-menu');
      }
      if (n === 'desktop') {
        await click('.exp-stops button:has-text("航迹室")');
        await l('.exp-stop').waitFor();
        await key('Escape');
        await l('.exp-stop').waitFor({ state: 'hidden' });
      }
      await tap(l('.waypoint-tag:visible').filter({ hasText: '试作间' }));
      await ready('试作间');
      await layout();
      await shot('workshop');
      if (n === 'desktop' || n === 'mobile') {
        if (await l('.exp-menu').isVisible()) {
          await click('.exp-stops-toggle');
          await click('.exp-walk-pop button:has-text("电路解谜")');
        } else await click('.exp-stops button:has-text("电路解谜")');
        await l('.pipe-tile').first().waitFor();
        for (const i of [0, 1, 1, 1, 3, 3, 4, 7, 8])
          await tap(l('.pipe-tile').nth(i));
        ok((await l('.game-status').innerText()).includes('接通'), 'puzzle');
        await click('[aria-label="关闭面板，返回探索"]');
        await l('.directory-sheet').waitFor({ state: 'hidden' });
      }
      await click('.exp-return');
      await ready('环行栈道');
      await click('.exp-map');
      await l('dialog[open]').waitFor();
      await shot('map');
      await click('.wa-rooms button:has-text("旧纸库")');
      await ready('旧纸库');
      await layout();
      await shot('library');
      await tap(l('.waypoint-tag').filter({ hasText: '全部文章' }));
      await l('.world-search input').fill('ICPC2022 合肥');
      await tap(l('.article-item').first());
      await l('.prose-archive').first().waitFor();
      await click('.exp-back-list');
      ok(
        (await l('.world-search input').inputValue()) === 'ICPC2022 合肥',
        'reader history',
      );
      await key('Escape');
      await l('.directory-sheet').waitFor({ state: 'hidden' });
      await key('m');
      await click('.wa-rooms button:has-text("航迹室")');
      await ready('航迹室');
      await layout();
      await shot('cockpit');
      await p.reload();
      await ready('航迹室');
      if (n === 'desktop' || n === 'mobile') {
        await click('.exp-map');
        await click('.wa-rooms button:has-text("走到街机")');
        await ready('试作间');
        await l('.exp-interact:has-text("游戏室")').waitFor();
        ok(
          await p.evaluate(() =>
            document.activeElement?.classList.contains('game-mount'),
          ),
          'arcade focus',
        );
        if (mobile) await click('.exp-interact');
        else await key('Space');
        await p.waitForURL('**/games?from=explore');
        await p.goBack();
        await ready('试作间');
        await l('.exp-interact:has-text("游戏室")').waitFor();
      }
      ok(!issues.length, JSON.stringify(issues));
      result.push(n + ' ok');
    } catch (e) {
      await shot('error');
      result.push([n, String(e).slice(0, 500), issues.slice(0, 6), p.url()]);
    } finally {
      await ctx.close();
    }
  }
  if (result.some((x) => Array.isArray(x))) throw Error(JSON.stringify(result));
  return result;
}
