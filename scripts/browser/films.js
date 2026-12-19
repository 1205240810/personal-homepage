// Playwright CLI entry point for a local production build containing the web encodes.
// oxlint-disable-next-line no-unused-vars -- Playwright CLI evaluates this function.
async function films(page) {
  const site = new URL(page.url());
  if (!['localhost', '127.0.0.1', '[::1]'].includes(site.hostname))
    throw Error('Open a local preview first');
  const tested = [];
  for (const width of [390, 1280]) {
    const mobile = width === 390;
    const ctx = await page
      .context()
      .browser()
      .newContext({
        viewport: { width, height: 844 },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: 'reduce',
      });
    const p = await ctx.newPage();
    const errors = [],
      media = [];
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      if (r.url().includes('/media/films/')) media.push(r.status());
    });
    const check = (ok, message) => {
      if (!ok) throw Error(width + 'px ' + message);
    };
    const press = (locator) => (mobile ? locator.tap() : locator.click());
    try {
      await p.goto(site.origin + '/videos');
      await p.locator('.cinema-feature').waitFor();
      await p.waitForLoadState('networkidle');
      check(
        media.length === 0,
        'featured film fetched before user interaction',
      );
      check(
        (await p
          .locator('.cinema-works button')
          .first()
          .getAttribute('aria-current')) === 'true',
        'latest film first',
      );
      await p.getByLabel('按影片类型筛选').selectOption('MV');
      await press(
        p
          .locator('.cinema-works button')
          .filter({ hasText: 'world.execute(me);' }),
      );
      check(
        new URL(p.url()).searchParams.get('film') === 'world-execute' &&
          (await p
            .locator('.cinema-credit')
            .innerText()
            .then((text) => text.includes('Nº 03'))),
        'phase edition link and ticket number',
      );
      await press(
        p.locator('.cinema-chapters button').filter({ hasText: '回车蝶变' }),
      );
      await p.waitForFunction(() => {
        const v = document.querySelector('video');
        return (
          !v.paused &&
          v.currentTime >= 99 &&
          v.currentTime < 106 &&
          v.textTracks[0]?.cues?.length === 92
        );
      });
      check(
        await p
          .locator('video')
          .evaluate(
            (v) =>
              Math.abs(v.duration - 212) < 0.15 &&
              v.textTracks[0]?.language === 'zh',
          ),
        'phase edition duration and captions',
      );
      await press(p.locator('.cinema-cues button').last());
      await p.waitForFunction(
        () => document.querySelector('video').currentTime >= 192,
      );
      await p.locator('video').evaluate((v) => {
        v.currentTime = v.duration - 0.4;
      });
      await press(p.getByText('看看下一部', { exact: true }));
      check(
        new URL(p.url()).searchParams.get('film') === 'last-singer',
        'next MV',
      );
      media.length = 0;
      await p.goto(site.origin + '/videos?film=last-singer');
      await p.locator('.cinema-feature').waitFor();
      await p.waitForLoadState('networkidle');
      check(media.length === 0, 'video fetched before user interaction');
      check(
        (await p.locator('.cinema-feature').getAttribute('data-film')) ===
          'last-singer',
        'film link',
      );
      await press(p.getByText('留张票根', { exact: true }));
      await p.locator('.cinema-ticket img').waitFor();
      check(
        await p
          .locator('.cinema-ticket img')
          .evaluate((img) => img.naturalWidth === 1080),
        'ticket',
      );
      await press(p.getByLabel('关闭票根'));
      await press(p.locator('.cinema-chapters button').nth(2));
      await p.waitForFunction(() => {
        const v = document.querySelector('video');
        return !v.paused && v.readyState >= 2 && v.currentTime > 222;
      });
      const paused = await p.locator('video').evaluate((v) => {
        v.pause();
        v.playbackRate = 1.25;
        return v.currentTime;
      });
      check(paused < 227, 'scene cue');
      for (const [mode, height] of [
        ['ECO', 480],
        ['HD', 1080],
        ['SD', 720],
      ]) {
        await p.getByLabel('画质').selectOption(mode);
        await p.waitForFunction((h) => {
          const v = document.querySelector('video');
          return v.videoHeight === h && v.readyState >= 2 && !v.seeking;
        }, height);
        check(
          await p
            .locator('video')
            .evaluate(
              (v, t) =>
                v.paused &&
                Math.abs(v.currentTime - t) < 0.25 &&
                v.playbackRate === 1.25,
              paused,
            ),
          'paused quality switch ' + mode,
        );
      }
      await press(p.locator('.cinema-cues button').nth(1));
      await p.waitForFunction(() => {
        const v = document.querySelector('video');
        return v.currentTime > 133 && v.currentTime < 138 && !v.paused;
      });
      await p.keyboard.press('Escape');
      await p.waitForFunction(
        () => !document.querySelector('video').hasAttribute('src'),
      );
      await p.getByLabel('按影片类型筛选').selectOption('短片');
      check(
        (await p.locator('.cinema-feature').getAttribute('data-film')) ===
          'bare-hands',
        'filter',
      );
      await press(p.locator('.cinema-play'));
      await p.waitForFunction(
        () => document.querySelector('video').currentTime > 0,
      );
      check(
        await p.locator('video').evaluate((v) => v.duration === 40),
        'short film duration',
      );
      await press(p.getByLabel('关闭放映'));
      check(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        'overflow',
      );
      check(media.includes(206), 'range playback');
      check(!errors.length, errors.join(', '));
      tested.push(width);
    } finally {
      await ctx.close();
    }
  }
  return tested;
}
