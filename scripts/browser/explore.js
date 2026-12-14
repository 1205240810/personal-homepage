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
          reducedMotion: n === 'desktop' ? 'no-preference' : 'reduce',
        });
    const p = await ctx.newPage(),
      issues = [];
    p.setDefaultTimeout(24000);
    p.setDefaultNavigationTimeout(60000);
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
        const quest = document
          .querySelector('.exp-quest')
          ?.getBoundingClientRect();
        if (document.documentElement.scrollWidth > innerWidth)
          bad.push('overflow');
        for (const e of document.querySelectorAll(
          '.exp-head button,.exp-head a,.exp-dock button,.waypoint-tag',
        )) {
          const b = e.getBoundingClientRect();
          if (
            e.matches('.waypoint-tag') &&
            b.width &&
            quest &&
            b.x < quest.right &&
            b.right > quest.x &&
            b.y < quest.bottom &&
            b.bottom > quest.y
          )
            bad.push(['quest overlaps', e.innerText]);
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
      await p.goto(base + '/explore?scene=hub&via=check#start');
      await ready('云上庭院');
      ok(p.url().endsWith('?via=check#start'), 'consuming scene ' + p.url());
      await click('.exp-menu');
      await l('.theme-switcher:visible').first().waitFor();
      await tap(l('.theme-switcher:visible').first());
      await l('html[data-theme=tech]').waitFor();
      await click('.exp-menu');
      await shot('dark');
      await click('.exp-menu');
      await tap(l('.theme-switcher:visible').first());
      await l('html[data-theme=default]').waitFor();
      await p.reload({ waitUntil: 'domcontentloaded' });
      await ready('云上庭院');
      await l('html[data-theme=default]').waitFor();
      await p.evaluate(() => document.fonts.ready);
      await layout();
      await shot('hub');
      await click('[aria-label=隐藏场景标记]');
      ok(!(await l('.waypoints').isVisible()), 'hidden');
      await click('[aria-label=显示场景标记]');
      await l('.waypoint:visible').first().waitFor();
      if (n === 'desktop' || n === 'mobile') {
        await click('.exp-menu');
        await click('.exp-scenic');
        await l('.exp-restore').waitFor();
        await click('.exp-restore');
        await click('.exp-menu');
        await shot('menu');
        await click('.score-options');
        await l('.score-mixer').waitFor();
        const slider = l('.score-mixer input');
        await slider.focus();
        await key('ArrowRight');
        ok((await slider.inputValue()) === '36', 'volume');
        await key('Escape');
        await p.waitForTimeout(200);
        if (await l('.exp-menu[aria-expanded=true]').count())
          await click('.exp-menu');
      }
      if (n === 'desktop') {
        await click('.exp-stops-toggle');
        await click('.exp-walk-pop button:has-text("航迹室")');
        await l('.exp-stop').waitFor();
        await key('Escape');
        await l('.exp-stop').waitFor({ state: 'hidden' });
      }
      await tap(l('.waypoint-tag:visible').filter({ hasText: '试作间' }));
      await ready('试作间');
      await layout();
      await shot('workshop');
      if (n === 'desktop' || n === 'mobile') {
        await click('.exp-stops-toggle');
        await click('.exp-walk-pop button:has-text("电路解谜")');
        await l('.pipe-tile').first().waitFor();
        for (const i of [0, 1, 1, 1, 3, 3, 4, 7, 8])
          await tap(l('.pipe-tile').nth(i));
        ok((await l('.game-status').innerText()).includes('接通'), 'puzzle');
        await click('[aria-label="关闭面板，返回探索"]');
        await l('.directory-sheet').waitFor({ state: 'hidden' });
      }
      await click('.exp-return');
      await ready('云上庭院');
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
      await p.reload({ waitUntil: 'domcontentloaded' });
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
      if (n === 'desktop' || n === 'mobile') {
        // Starting from the arcade also restores an existing save.
        for (const [room, title, item] of [
          ['life', '航迹室', 'sleepy-eye'],
          ['undergraduate', '旧纸库', 'paper-crane'],
          ['graduate', '试作间', 'pocket-mecha'],
        ]) {
          if (!(await l('.quest-sheet').isVisible())) await click('.exp-quest');
          await l('.quest-sheet').waitFor();
          if (room === 'life') await shot('quest');
          await click('.quest-sheet button[data-quest-room="' + room + '"]');
          await ready(title);
          await p.waitForFunction((id) => {
            const state = JSON.parse(
              localStorage.getItem('mecha-archive-world-v1') || '{}',
            );
            return state.discoveries?.includes(id);
          }, item);
          await layout();
          await shot('found-' + room);
        }
        if (!(await l('.quest-sheet').isVisible())) await click('.exp-quest');
        ok(
          (await l('.quest-sheet button[data-found=true]').count()) === 3,
          'all echoes found',
        );
        await click('.quest-return');
        await ready('云上庭院');
        await l('.exp-quest[data-complete="true"]').waitFor();
        if (n === 'desktop') {
          await p.waitForTimeout(1270);
          await shot('echoes');
          await p.waitForTimeout(990);
          await shot('halo');
          await p.waitForTimeout(1840);
        }
        await shot('awakened');
        await p.reload({ waitUntil: 'domcontentloaded' });
        await ready('云上庭院');
        await l('.exp-quest[data-complete="true"]').waitFor();
        ok(!(await l('.exp-toast').isVisible()), 'automatic repeat');
        ok(
          (await p.evaluate(() => localStorage.getItem('courtyard-volume'))) ===
            '0.36',
          'saved volume',
        );
        await click('.exp-quest');
        await click('.quest-replay');
        await l('.exp-toast').filter({ hasText: '守望机甲' }).waitFor();
        await ready('云上庭院');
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
