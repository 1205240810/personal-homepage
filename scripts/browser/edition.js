// Local production preview. See docs/design/folio-art.md.
// oxlint-disable-next-line no-unused-vars -- Playwright CLI evaluates this function.
async function edition(page) {
  const site = new URL(page.url());
  if (!['localhost', '127.0.0.1', '[::1]'].includes(site.hostname))
    throw Error('Open a local preview first');
  const tested = [];
  for (const width of [1440, 768, 390, 320]) {
    const touch = width < 900;
    const ctx = await page
      .context()
      .browser()
      .newContext({
        viewport: { width, height: touch ? 844 : 900 },
        reducedMotion: 'reduce',
        hasTouch: touch,
        isMobile: touch,
      });
    try {
      await ctx.addInitScript(
        (theme) => localStorage.setItem('tscjj-theme', theme),
        width === 390 || width === 768 ? 'tech' : 'default',
      );
      const p = await ctx.newPage();
      p.setDefaultTimeout(10000);
      const loc = (selector) => p.locator(selector);
      const check = (ok, why) => {
        if (!ok) throw Error(width + 'px ' + why + ' ' + p.url());
      };
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      let requests = 0,
        catalogue;
      await p.route('**/api/discover', async (route) => {
        requests++;
        if (requests === 1) return route.abort();
        const response = await route.fetch();
        catalogue = await response.json();
        return route.fulfill({ response });
      });
      const open = async (path) => {
        const response = await p.goto(site.origin + path);
        check(response.ok(), 'navigation');
        await p.waitForFunction(() => document.readyState === 'complete');
      };
      await open('/');
      check(requests === 0, 'search loaded on page entry');
      const next = loc('.folio-edition figcaption button').last();
      await next.click();
      await loc('.folio-figure img').evaluate((img) => img.decode());
      const title = await loc('.edition-note span').last().innerText();
      await loc('.folio-figure').click();
      check(
        (await loc('.drawing-heading h2').innerText()) === title,
        'gallery lost frame',
      );
      await p.keyboard.press('Control+k');
      check(!(await loc('.find-dialog').isVisible()), 'two dialogs');
      await p.keyboard.press('Escape');
      await loc('.folio-gallery').waitFor({ state: 'hidden' });
      await p.keyboard.press('Control+k');
      await loc('.find-note button').click();
      const first = loc('#site-results a').first();
      const input = loc('.find-query input');
      await first.waitFor();
      check(requests === 2 && catalogue?.length, 'retry');
      check(
        new Set(catalogue.map((x) => x.href)).size === catalogue.length,
        'duplicate targets',
      );
      check(
        catalogue.every(
          (x) =>
            !x.href.includes('vault') &&
            !x.href.includes('draft') &&
            !x.html &&
            !x.src,
        ),
        'private data in search',
      );
      for (const [term, path] of [
        ['围棋 联机', '/games/go/online'],
        ['SG 函数', '/posts/game-theory'],
        ['黑胶', '/videos?film=last-singer'],
        ['world execute', '/videos?film=world-execute'],
        ['世界执行', '/videos?film=world-execute'],
        ['Mili 回车', '/videos?film=world-execute'],
        ['键盘乐队', '/band'],
        ['Sunny', 'https://tscjj.com/sunny/'],
      ]) {
        await input.fill(term);
        check((await first.getAttribute('href')) === path, 'query ' + term);
      }
      await input.dispatchEvent('keydown', {
        key: 'Enter',
        isComposing: true,
        bubbles: true,
      });
      check(await input.isVisible(), 'IME selected an entry');
      await input.fill('没有这项内容abcdef987');
      check((await loc('#site-results a').count()) === 0, 'empty state');
      await loc('.find-clear').click();
      check(
        await input.evaluate(
          (el) => el === document.activeElement && !el.value,
        ),
        'clear and refocus',
      );
      await p.keyboard.press('Escape');
      await loc('.find-dialog').waitFor({ state: 'hidden' });
      await loc('.site-find').click();
      await first.waitFor();
      check(requests === 2, 'duplicate fetch');
      await input.fill('OSPF');
      await input.press('ArrowDown');
      const selected = await loc(
        '#site-results a[aria-selected=true]',
      ).getAttribute('href');
      check(selected?.startsWith('/workbench?project='), 'keyboard selection');
      await input.press('Enter');
      await loc('.library-demo header h2').first().waitFor();
      check(p.url() === site.origin + selected, 'project deep link');
      // A closing Base UI panel may remain mounted for a frame. A layout
      // observer catches the transient extra grid row that a still frame misses.
      const overlap = await p.evaluateHandle(() => {
        const root = document.querySelector('.project-library');
        const state = { duplicate: false };
        const observer = new MutationObserver(() => {
          for (const selector of ['.library-project-panel', '.guide-detail']) {
            if (
              [...root.querySelectorAll(selector)].filter(
                (panel) => panel.clientHeight,
              ).length > 1
            )
              state.duplicate = true;
          }
        });
        observer.observe(root, {
          childList: true,
          subtree: true,
          attributes: true,
        });
        return { state, observer };
      });
      for (const kind of ['workflow', 'bridge']) {
        await loc(
          '.library-project-list [data-project-kind="' + kind + '"]',
        ).click();
        const steps = loc('.guide-step-list:visible [role=tab]');
        await steps.first().focus();
        await p.keyboard.press('ArrowRight');
        await p.keyboard.press('Enter');
        check(
          (await steps.nth(1).getAttribute('aria-selected')) === 'true',
          'keyboard guide selection',
        );
        await steps.last().click();
        const heading = await loc('.guide-detail:visible h3').innerText();
        check((await steps.last().innerText()).includes(heading), 'guide step');
      }
      check(
        !(await overlap.evaluate(({ state, observer }) => {
          observer.disconnect();
          return state.duplicate;
        })),
        'two tab panels in the same layout',
      );
      await overlap.dispose();
      await open('/projects');
      await loc('[value="diagram"]').check();
      const count = await loc('.project-diagram:visible').count();
      check(
        count === catalogue.filter((x) => x.kind === '作品').length,
        'project diagrams',
      );
      await loc('[value="cover"]').check();
      check((await loc('.ed-figure').count()) === count, 'project covers');
      await open('/about');
      await loc('.ed-album a').first().click();
      await loc('.demo-photo-evidence').waitFor();
      check(p.url().endsWith('#photo-68'), 'album permalink');
      await open('/archive');
      await loc('.ed-search input').focus();
      await p.keyboard.press('Control+k');
      check(!(await loc('.find-dialog').isVisible()), 'stole editor shortcut');
      await loc('input[name="lab"]').check();
      await p.waitForURL('**/archive?lab=1');
      const labs = await loc('.ed-entry').count();
      check(
        labs > 0 && labs === (await loc('.ed-has-lab').count()),
        'experiment filter',
      );
      await loc('.ed-tally button').click();
      await loc('#year-2022 [href="#year-2020"]').click();
      await p.waitForURL('**/archive#year-2020');
      await loc('#year-2020 [href="#archive-search"]').click();
      await loc('.ed-search input').fill('game theory');
      await loc('.ed-entry[href="/posts/game-theory"]').click();
      await loc('.katex').first().waitFor({ state: 'attached' });
      if (touch) await loc('.reading-toc summary').click();
      const link = loc('.reading-toc a').nth(13);
      await link.click();
      await p.waitForFunction(
        () =>
          document.querySelector('.reading-toc a[aria-current]')?.hash ===
            location.hash && !!location.hash,
      );
      check(
        (await loc('.reading-toc').evaluate((el) => el.open)) === !touch,
        'outline state',
      );
      // Jump back over multiple blank viewports without changing the hash.
      await p.evaluate(() => {
        const hash = document.querySelectorAll('.reading-toc a')[3].hash;
        document
          .getElementById(decodeURIComponent(hash.slice(1)))
          .scrollIntoView({ behavior: 'instant' });
      });
      await p.waitForFunction(() =>
        document
          .querySelectorAll('.reading-toc a')[3]
          .hasAttribute('aria-current'),
      );
      await open('/posts/cnblogs-14630466');
      await loc('.reading-figure .katex').nth(6).waitFor({ state: 'attached' });
      check(!(await loc('.katex-error').count()), 'math render');
      check(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        'article overflow',
      );
      // Never write to the user's actual clipboard.
      await p.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: async (text) => {
              window.testCopy = text;
            },
          },
        });
      });
      const copy = loc('[data-copy-code]').first();
      await copy.click();
      await p.waitForFunction(
        () =>
          window.testCopy ===
          document.querySelector('.reading-code pre code')?.textContent,
      );
      await p.evaluate(() => {
        navigator.clipboard.writeText = async () => {
          throw Error('denied');
        };
      });
      await copy.click();
      await p.waitForFunction(
        () =>
          window.getSelection()?.toString().trim() === window.testCopy.trim(),
      );
      await open('/games/life?mode=daily');
      const challenges = loc('.life-challenge-list');
      const choices = challenges.locator('button');
      await challenges.locator('button:enabled[aria-pressed=true]').waitFor();
      for (const button of [choices.last(), choices.nth(1), choices.first()]) {
        await button.click();
        await p.waitForFunction(() => {
          const list = document.querySelector('.life-challenge-list');
          const row = list.getBoundingClientRect();
          const active = list
            .querySelector('[aria-pressed=true]')
            .getBoundingClientRect();
          return active.left >= row.left - 1 && active.right <= row.right + 1;
        });
        check(
          (await button.getAttribute('aria-pressed')) === 'true',
          'challenge selection',
        );
      }
      await open('/games/behind?game=gomoku');
      const stones = loc('.gomoku-board .go-stone[data-n]');
      await stones.first().waitFor();
      check(
        await stones.evaluateAll(
          (nodes) =>
            nodes.length === 8 &&
            nodes.every((node) =>
              node
                .closest('button')
                .getAttribute('aria-label')
                ?.includes('第 ' + node.dataset.n + ' 手'),
            ),
        ),
        'numbered stones must announce the move number',
      );
      check(!errors.length, errors.join(', '));
      tested.push({ width, projects: count, labs, entries: catalogue.length });
    } finally {
      await ctx.close();
    }
  }
  return tested;
}
