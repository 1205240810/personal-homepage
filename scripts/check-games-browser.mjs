/**
 * Browser acceptance against a running local site and relay. See docs/GAMES-BROWSER.md.
 * Use the Playwright CLI's isolated browser, with a fresh storage context per game.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { GAMES } from '../lib/games/catalog.ts';
import { LESSONS } from '../lib/games/lessons.ts';

async function exercise(
  browserPage,
  { base, id, path, online, width, theme, output, correct },
) {
  const mobile = width < 640;
  const contexts = [];
  const errors = [];
  const check = (ok, message) => {
    if (!ok) throw new Error(message);
  };
  const result = { base, path, width, theme, errors };
  const seats = new Map();
  const states = new Map();
  const sockets = new Map();
  async function open(phone, color, url) {
    const ctx = await browserPage
      .context()
      .browser()
      .newContext({
        viewport: {
          width: phone ? (mobile ? width : 390) : mobile ? 1280 : width,
          height: phone ? 844 : 900,
        },
        hasTouch: phone,
        isMobile: phone,
        reducedMotion: 'reduce',
      });
    contexts.push(ctx);
    await ctx.addInitScript(
      (t) => localStorage.setItem('tscjj-theme', t),
      color,
    );
    const p = await ctx.newPage();
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    p.on('websocket', (ws) => {
      if (!ws.url().endsWith('/play/ws')) return;
      sockets.set(p, ws);
      ws.on('framereceived', ({ payload }) => {
        // Old sockets can deliver an action during reload. Keep the state and
        // joined seat from the same connection, just as the client does.
        if (sockets.get(p) !== ws) return;
        const m = JSON.parse(payload);
        if (m.t === 'joined') seats.set(p, m.seat);
        if (m.t === 'state') states.set(p, m);
        if (m.t === 'error') errors.push(m.message);
      });
    });
    const response = await p.goto(url, { timeout: 45000 });
    check(response?.ok(), 'HTTP ' + response?.status());
    await p.locator('.game-rules-trigger').waitFor();
    await p.waitForFunction(
      (t) => document.documentElement.dataset.theme === t,
      color,
    );
    return p;
  }
  const at = (p, s) => p.locator(s).first();
  const button = (p, name) => p.getByRole('button', { name }).first();
  const press = async (l) => {
    if (l.page().viewportSize().width < 640) await l.tap();
    else await l.click();
  };
  const hit = (p, s) => press(at(p, s));
  const tap = (p, name) => press(button(p, name));
  const wait = async (fn, why) => {
    const end = Date.now() + 15000;
    while (!(await fn())) {
      if (Date.now() > end) throw new Error(why);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  };
  const label = async (p, s) => at(p, s).getAttribute('aria-label');
  async function layout(p) {
    const size = await p.evaluate(() => ({
      w: document.documentElement.clientWidth,
      full: document.documentElement.scrollWidth,
      viewport: innerWidth,
      missing: [
        ...document.querySelectorAll(
          'svg use[href^="#"],svg [fill^="url(#"],svg [stroke^="url(#"]',
        ),
      ].flatMap((node) => {
        const ids = [
          node.getAttribute('href')?.match(/^#([\w:-]+)$/)?.[1],
          ...['fill', 'stroke'].map(
            (attr) =>
              node.getAttribute(attr)?.match(/^url\(#([\w:-]+)\)$/)?.[1],
          ),
        ].filter(Boolean);
        return ids.filter((id) => !document.getElementById(id));
      }),
      broken: [...document.images].filter((i) => i.complete && !i.naturalWidth)
        .length,
    }));
    check(
      size.full <= size.w + 1 &&
        size.w === p.viewportSize().width &&
        !size.missing.length &&
        !size.broken,
      'layout/image ' + JSON.stringify(size),
    );
  }
  async function rules(p) {
    const trigger = at(p, '.game-rules-trigger');
    // A server-rendered button can appear before hydration. Retry only while collapsed.
    for (
      let i = 0;
      i < 3 && (await trigger.getAttribute('aria-expanded')) !== 'true';
      i++
    ) {
      await press(trigger);
      await at(p, '.game-rules-panel')
        .waitFor({ timeout: 1600 })
        .catch(() => {});
    }
    await at(p, '.game-rules-panel').waitFor();
    check(
      (await trigger.getAttribute('aria-controls')) ===
        (await at(p, '.game-rules-panel').getAttribute('id')),
      'rules button does not point to the displayed panel',
    );
    check(
      await at(p, '.game-rules-panel').evaluate(
        (el) =>
          el.matches(':modal') &&
          el.contains(document.activeElement) &&
          el.scrollWidth <= el.clientWidth + 1,
      ),
      'rules panel focus or width',
    );
    await layout(p);
    if (p.viewportSize().width < 640) await hit(p, '.game-rules-close');
    else await p.keyboard.press('Escape');
    await at(p, '.game-rules-panel').waitFor({ state: 'hidden' });
    await wait(
      () => trigger.evaluate((el) => document.activeElement === el),
      'rules did not restore focus',
    );
    await p.keyboard.press('?');
    await at(p, '.game-rules-panel[open]').waitFor();
    await p.keyboard.press('?');
    await at(p, '.game-rules-panel').waitFor({ state: 'hidden' });
    await wait(
      () =>
        trigger.evaluate(
          (el) =>
            el.getAttribute('aria-expanded') === 'false' &&
            document.activeElement === el,
        ),
      'rules shortcut did not restore focus',
    );
    await layout(p);
  }
  async function lesson(p) {
    const trigger = at(p, '.atlas-learn');
    await press(trigger);
    const panel = at(p, '.atlas-lesson[open]');
    await panel.waitFor();
    check(
      await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      'lesson overflows its dialog',
    );
    check(
      (await panel.locator('.atlas-diagram').getAttribute('data-example')) ===
        id,
      'wrong diagram',
    );
    check(
      (await panel.locator('.atlas-online-tip').count()) === Number(online),
      'wrong game mode in lesson',
    );
    const diagram = panel.locator('.atlas-diagram svg');
    const before = await diagram.innerHTML();
    check(
      before.includes('<g') ||
        before.includes('<path') ||
        before.includes('<rect'),
      'lesson illustration missing',
    );
    const choices = panel.locator('.atlas-options button');
    check((await choices.count()) === 3, 'missing lesson choices');
    const wrong = choices.nth((correct + 1) % 3);
    await press(wrong);
    await panel
      .locator('.atlas-verdict strong', { hasText: '再试一次' })
      .waitFor();
    check(
      (await wrong.getAttribute('data-reply')) === 'no',
      'wrong answer not marked',
    );
    await press(panel.getByRole('button', { name: '重做' }));
    check(
      (await panel.locator('[data-reply]').count()) === 0,
      'retry did not clear answer',
    );
    const right = choices.nth(correct);
    await press(right);
    await panel
      .locator('.atlas-verdict strong', { hasText: '答对了' })
      .waitFor();
    check(
      (await right.getAttribute('data-reply')) === 'yes',
      'correct answer not marked',
    );
    check(
      (await diagram.innerHTML()) !== before,
      'lesson did not illustrate the result',
    );
    await layout(p);
    await press(panel.getByRole('button', { name: '回到游戏' }));
    await panel.waitFor({ state: 'hidden' });
    await wait(
      () => trigger.evaluate((el) => document.activeElement === el),
      'lesson did not restore focus',
    );
    result.lesson = true;
  }
  async function table(p) {
    if (id === 'hanami') {
      // AI may open with a gift or two trays. The responder must choose
      // before their own four action buttons become available.
      const action = 'button.hn-token:enabled';
      const offer = '.hn-offer.is-mine button.hn-pick:enabled';
      await at(p, action + ', ' + offer).waitFor();
      if (await at(p, offer).isVisible()) {
        await hit(p, offer);
        result.respondedToOffer = true;
      }
      await hit(p, action);
      await hit(p, 'button.hn-slot:enabled');
      await hit(p, '.hn-confirm .kit-primary');
      await at(p, '.hn-mine-hidden').waitFor();
    } else if (id === 'bazaar') {
      const before = await label(p, '.bz-deck');
      await hit(p, '.bz-actions [data-shortcut=c]');
      await wait(
        async () => (await label(p, '.bz-deck')) !== before,
        'market refill',
      );
    } else if (id === 'brocade') {
      check(
        await at(p, '.bc-table').evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            [...el.querySelectorAll('.bc-card')].every(
              (card) => card.scrollHeight <= card.clientHeight + 1,
            ),
        ),
        'loom clips playable columns',
      );
      await hit(p, '.bc-deck:enabled');
      await tap(p, /暗订一张/);
      await at(p, '.bc-reserved:not(.is-opp) .bc-pick').waitFor();
    } else if (id === 'expedition') {
      await hit(p, '.ex-hand-card:enabled');
      await hit(p, '.ex-actions [data-shortcut=p]');
      const before = await label(p, '.ex-deck');
      await hit(p, '.ex-deck:enabled');
      await wait(
        async () =>
          (await label(p, '.ex-deck')) !== before &&
          (await p.locator('.ex-hand-card').count()) === 8,
        'draw from deck',
      );
    } else if (id === 'glaze') {
      await hit(p, '.gz-pick:enabled');
      await hit(p, '.gz-line.can-drop');
      await at(p, '.gz-board.is-me .gz-line .gz-tile').waitFor();
    }
  }
  async function checkDrawing(p, id) {
    const size = await at(p, '.' + id + '-board').evaluate((el) => {
      const svg = el.querySelector('svg').getBoundingClientRect();
      const board = el.getBoundingClientRect();
      const cells = [...el.querySelectorAll('button')];
      const unique = new Set(
        cells.map((cell) => {
          const r = cell.getBoundingClientRect();
          return [Math.round(r.left), Math.round(r.top)].join(',');
        }),
      );
      return {
        width: svg.width,
        height: svg.height,
        board: board.width,
        cells: cells.length,
        unique: unique.size,
      };
    });
    check(
      size.width > size.board * 0.94 &&
        size.height > size.board * 0.94 &&
        size.cells > 0 &&
        size.unique === size.cells,
      'board drawing and controls ' + JSON.stringify(size),
    );
  }
  async function solo(p) {
    const changed = async (selector) => {
      const prev = await label(p, selector);
      await hit(p, selector);
      await wait(
        async () => (await label(p, selector)) !== prev,
        'unchanged ' + selector,
      );
    };
    switch (id) {
      case 'signal-pulse':
        await changed('.pulse-daily .pulse-cell');
        await changed('.pulse-game:not(.pulse-daily) .pulse-cell');
        await tap(p, /撤回灯阵上一步/);
        break;
      case 'circuit-repair':
        await changed('.circuit-cell:not(.is-cross)');
        break;
      case 'fault-finder':
        await changed('.fault-cell');
        break;
      case 'mech-sweeper':
        await hit(p, '.sweeper-cell[aria-label*=扫描起点]');
        await at(
          p,
          '.sweeper-cell:is([aria-label*=安全],[aria-label*=信号])',
        ).waitFor();
        break;
      case 'life':
      case 'langton': {
        const counter = p.getByTestId(
          id === 'life' ? 'life-generation' : 'langton-steps',
        );
        if (id === 'life') {
          await tap(p, /放入滑翔机/);
          check(
            (await p.getByTestId('life-population').innerText()) === '5',
            'glider',
          );
        }
        const before = Number(await counter.innerText());
        await tap(p, /单步/);
        await wait(
          async () => Number(await counter.innerText()) === before + 1,
          'single step',
        );
        if (id === 'life')
          check(
            (await p.getByTestId('life-population').innerText()) === '5',
            'glider evolution',
          );
        break;
      }
      case 'sand': {
        await tap(p, /暂停 \(空格\)/);
        await tap(p, /清空 \(C\)/);
        await hit(p, '.sand-canvas');
        const count = p.getByTestId('sand-total');
        await wait(
          async () => Number(await count.innerText()) > 0,
          'sand draw',
        );
        await tap(p, /存到本机/);
        await p.reload();
        await tap(p, /读取存档/);
        await wait(
          async () => Number(await count.innerText()) > 0,
          'sand reload',
        );
        break;
      }
      case 'laser': {
        const turn = '.laser-grid button:nth-child(5)';
        await hit(p, turn);
        if (!(await at(p, '.game-result.is-win').isVisible()))
          await hit(p, turn);
        await at(p, '.game-result.is-win').waitFor();
        await p.reload();
        await button(p, /第一次转弯.*最佳/).waitFor();
        break;
      }
      case 'flow': {
        await checkDrawing(p, 'flow');
        await tap(p, /提示 \(H\)/);
        await wait(
          async () =>
            Number(await p.getByTestId('flow-connected').innerText()) > 0,
          'connect a path',
        );
        await at(p, '.flow-svg polyline').waitFor();
        await tap(p, /^重来$/);
        await wait(
          async () =>
            Number(await p.getByTestId('flow-connected').innerText()) === 0,
          'reset paths',
        );
        break;
      }
      case 'hashi': {
        await checkDrawing(p, 'hashi');
        const pts = await p
          .locator('.hashi-island')
          .evaluateAll((ls) =>
            ls.map((l) =>
              l
                .getAttribute('aria-label')
                .match(/\d+/g)
                .slice(0, 2)
                .map(Number),
            ),
          );
        const [y, x] = pts[0];
        const next = pts
          .map(([r, c], i) => ({
            i,
            d:
              r === y || c === x ? Math.abs(r - y) + Math.abs(c - x) : Infinity,
          }))
          .slice(1)
          .sort((a, b) => a.d - b.d)[0];
        await hit(p, '.hashi-island');
        await press(p.locator('.hashi-island').nth(next.i));
        check(
          (await label(p, '.hashi-island')).includes('已有 1'),
          'bridge not added',
        );
        break;
      }
      case 'maze': {
        const before = await label(p, '.maze canvas');
        await button(p, /看答案/).waitFor();
        await wait(() => button(p, /看答案/).isEnabled(), 'maze generation');
        for (const d of ['Right', 'Down']) {
          if (mobile)
            await hit(p, '.maze-pad .is-' + (d === 'Right' ? 'e' : 's'));
          else await at(p, '.maze canvas').press('Arrow' + d);
          if ((await label(p, '.maze canvas')) !== before) break;
        }
        check((await label(p, '.maze canvas')) !== before, 'maze movement');
        break;
      }
      case 'rulewords':
      case 'timeloop': {
        const move = async (d) =>
          mobile
            ? hit(p, '.maze-pad .is-' + (d === 'R' ? 'e' : 's'))
            : at(p, id === 'rulewords' ? '.rw-board' : '.tl-board').press(
                d === 'R' ? 'ArrowRight' : 'ArrowDown',
              );
        for (const d of 'RRR') await move(d);
        if (id === 'timeloop') await tap(p, /回溯 \(T\)/);
        for (const d of id === 'timeloop' ? 'RRRDDD' : 'RRR') await move(d);
        await at(p, '.game-result.is-win').waitFor();
        await p.reload();
        await p
          .getByText(/已通关 1/)
          .first()
          .waitFor();
        break;
      }
      case 'sudoku': {
        const cell = at(p, '.sg-cell[aria-label*=空白]');
        const n = await cell.getAttribute('data-cell');
        await press(cell);
        await tap(p, /^填入 4$/);
        await tap(p, /暂停游戏/);
        await tap(p, /继续练习/);
        await p.reload();
        await p
          .locator('.sg-cell[data-cell="' + n + '"]')
          .filter({ hasText: '4' })
          .waitFor();
        break;
      }
      case 'yahtzee': {
        // A rotated face can exist in the DOM even when WebKit culls its pips.
        // Inspect the resting layer as well as the game state after a reload.
        const checkDice = async () => {
          const rows = await p.locator('.yd-table .yd-die').evaluateAll((dice) =>
            dice.map((die) => {
              const faces = [...die.querySelectorAll('.yd-face')].filter(
                (el) => getComputedStyle(el).visibility === 'visible',
              );
              const face = faces[0];
              const expected = die.getAttribute('aria-label')?.match(/([1-6]) 点/)?.[1];
              return (
                faces.length === 1 &&
                face.dataset.face === expected &&
                face.querySelectorAll('.pip').length === Number(expected) &&
                getComputedStyle(face).transform === 'none' &&
                getComputedStyle(face.parentElement).transform === 'none'
              );
            }),
          );
          check(rows.length === 5 && rows.every(Boolean), 'hidden or incorrect dice');
        };
        await at(p, '.yd-roll').waitFor();
        await checkDice();
        await hit(p, '.yd-roll');
        await hit(p, '.yd-die');
        await p.reload();
        await tap(p, /^继续$/);
        await button(p, /骰子 1，.*已保留/).waitFor();
        await checkDice();
        break;
      }
      case 'stud':
        await hit(p, '.st-end-panel .st-primary');
        await at(
          p,
          '.st-main-actions button:enabled, .st-end-panel .st-secondary',
        ).waitFor();
        if (!(await at(p, '.st-end-panel').isVisible())) await tap(p, /弃牌/);
        await at(p, '.st-end-panel .st-secondary').waitFor();
        break;
      case 'blackjack': {
        await tap(p, /开始对局/);
        const stand = button(p, /^停牌/);
        const decline = button(p, /^不买保险/);
        await wait(
          async () =>
            (await at(p, '.sbj-app').getAttribute('data-phase')) !== 'dealing',
          'blackjack initial cards',
        );
        if (await at(p, '.sbj-app[data-phase="insurance"]').isVisible())
          await press(decline);
        await wait(
          async () =>
            (await stand.isEnabled({ timeout: 300 }).catch(() => false)) ||
            (await at(p, '.sbj-review').isVisible()),
          'blackjack deal',
        );
        if (!(await at(p, '.sbj-review').isVisible())) {
          const hidden = at(p, '.sbj-dealer-cards .bj-is-hidden');
          check(
            (await hidden.locator('.bj-card-face').count()) === 0 &&
              (await hidden.locator('.bj-card-back').count()) === 1,
            'hole card must have only a back',
          );
          await press(stand);
        }
        await at(p, '.sbj-review').waitFor();
        const visible = p.locator('.sbj-cards .bj-card:not(.bj-is-hidden)');
        check(
          (await visible.count()) >= 3 &&
            (await visible.locator('.bj-card-back').count()) === 0 &&
            (await visible.locator('.bj-card-face').count()) === (await visible.count()),
          'a card back covers revealed cards',
        );
        break;
      }
      case 'holdem-lab':
        await tap(p, /开始练习/);
        await wait(
          async () =>
            (await at(p, '.poker-finish').isVisible()) ||
            (await button(p, /^弃牌/)
              .isEnabled({ timeout: 300 })
              .catch(() => false)),
          'first poker decision or result',
        );
        if (!(await at(p, '.poker-finish').isVisible())) {
          await tap(p, /^弃牌/);
          await at(p, '.poker-seat.is-hero.is-folded').waitFor();
          if (width <= 700)
            check(
              await p.evaluate(() => {
                const box = (s) =>
                  document.querySelector(s).getBoundingClientRect();
                const seat = box('.poker-seat-0');
                return (
                  box('.poker-center').bottom <= seat.top + 1 &&
                  seat.bottom <= box('.poker-action-ribbon').top + 1
                );
              }),
              'poker hand overlaps the board or status',
            );
        }
        break;
      case 'chess':
        await tap(p, /^e2 /);
        await tap(p, /^e4/);
        await wait(
          async () => /e4\s+\S+/.test(await at(p, '.chess-moves').innerText()),
          'black reply',
        );
        break;
      case 'go':
      case 'gomoku':
        await press(p.locator('.go-pt').nth(id === 'go' ? 40 : 112));
        await p.locator('.go-stone').nth(1).waitFor();
        break;
      case 'quoridor':
        await hit(p, '.qd-cell.is-target');
        await at(p, '.qd-cell.is-target').waitFor();
        check(
          !(await at(p, '.qd-cell[aria-label^="e1 朱方"]').count()),
          'pawn unchanged',
        );
        break;
      case 'junqi':
        await p.getByLabel('执子', { exact: true }).selectOption('0');
        await p.getByLabel('预设阵型').selectOption('center');
        await tap(p, /^开战$/);
        await tap(p, /我方D1 铁路 我方军长/);
        await tap(p, /我方D2 行营 空 可走/);
        await p.getByText('第 2 步', { exact: true }).waitFor();
        break;
      case 'hanami':
      case 'expedition':
      case 'bazaar':
      case 'glaze':
      case 'brocade':
        await tap(p, /^开局$/);
        await table(p);
        break;
      default:
        throw new Error('Missing game action for ' + id);
    }
  }
  async function pair(a) {
    await hit(a, '.play-lobby button.kit-primary');
    await a.waitForURL(/room=/);
    const b = await open(
      !mobile,
      theme === 'tech' ? 'default' : 'tech',
      mobile ? base + path : a.url(),
    );
    result.join = mobile ? 'room code' : 'invitation';
    if (mobile) {
      const code = (await at(a, '.play-room strong').innerText()).trim();
      const input = at(b, '.play-code input');
      const submit = at(b, '.play-lobby button[type=submit]');
      await input.fill('!!!!!!');
      await wait(() => submit.isDisabled(), 'invalid code must not submit');
      await input.fill(id === 'go' ? a.url() : code.toLowerCase());
      await wait(
        async () => (await input.inputValue()) === code,
        'normalize room code',
      );
      await press(submit);
    }
    const players = [a, b];
    await wait(
      () => players.every((p) => states.get(p)?.seats.every((s) => s.online)),
      'two seated clients',
    );
    check(seats.get(a) === 0 && seats.get(b) === 1, 'distinct seats');
    await rules(b);
    const initial = states.get(a).version;
    const actor = async (s) => {
      let found;
      await wait(async () => {
        for (const p of players)
          if ((await at(p, s).isVisible()) && (await at(p, s).isEnabled())) {
            found = p;
            return true;
          }
        return false;
      }, 'active player ' + s);
      return found;
    };
    if (['hanami', 'expedition', 'bazaar', 'glaze', 'brocade'].includes(id)) {
      const controls = {
        hanami: 'button.hn-token:enabled',
        expedition: '.ex-hand-card:enabled',
        bazaar: '.bz-actions [data-shortcut=c]:enabled',
        glaze: '.gz-pick:enabled',
        brocade: '.bc-deck:enabled',
      };
      await table(await actor(controls[id]));
    } else if (id === 'go' || id === 'gomoku') {
      for (const n of [40, 41]) {
        const p = await actor('.go-pt:enabled:not([aria-disabled=true])');
        await press(p.locator('.go-pt').nth(n));
        await Promise.all(
          players.map((q) =>
            q
              .locator('.go-stone')
              .nth(n - 40)
              .waitFor(),
          ),
        );
      }
      if (id === 'go') {
        const original = states.get(a).view.you;
        await tap(a, /请求悔棋/);
        await tap(b, /^同意$/);
        await wait(
          () => players.every((p) => states.get(p).view.moves.length < 2),
          'undo',
        );
        for (let i = 0; i < 2; i++) {
          const before = states.get(a).view.positionRevision;
          const p = await actor('.go-pt:enabled');
          await tap(p, /停一手/);
          await wait(
            () =>
              players.every(
                (q) => states.get(q).view.positionRevision > before,
              ),
            'pass',
          );
        }
        await Promise.all(players.map((p) => tap(p, /确认结果/)));
        await Promise.all(players.map((p) => tap(p, /再来一局（交换黑白）/)));
        await wait(
          () =>
            states.get(a).view.you !== original &&
            players.every((p) => {
              const v = states.get(p).view;
              return v.phase === 'play' && !v.moves.length;
            }),
          'swap colours and clear board',
        );
        result.rematched = true;
      }
    } else if (id === 'quoridor') {
      const s = '.qd-cell.is-target';
      await hit(await actor(s), s);
    } else if (id === 'junqi') {
      await Promise.all(players.map((p) => tap(p, /布阵完成/)));
      const p = await actor(
        '.jq-board:not(.is-deploy) .jq-cell:not([aria-disabled=true])',
      );
      await hit(p, '.jq-cell:not([aria-disabled=true])');
      await hit(p, '.jq-cell:is(.is-attack,.is-target)');
      await Promise.all(players.map((q) => at(q, '.jq-trace.is-to').waitFor()));
    } else if (id === 'blackjack') {
      for (let i = 0; i < 8 && states.get(a).view.result; i++) {
        const previous = states.get(a).view.positionRevision;
        await Promise.all(players.map((p) => hit(p, '.pt-outcome button')));
        await wait(
          () =>
            players.every(
              (p) =>
                !states.get(p).view.ready.some(Boolean) &&
                states.get(p).view.positionRevision > previous,
            ),
          'next deal',
        );
      }
      for (const p of players) {
        const v = states.get(p).view;
        check(
          v.hands[v.you][0] != null &&
            v.hands[1 - v.you][0] === null &&
            v.totals[1 - v.you] === null,
          'private blackjack hand',
        );
      }
      for (let i = 0; i < 2 && !states.get(a).view.result; i++) {
        const s = '.pt-actions [data-shortcut=s]:enabled';
        const p = await actor(s);
        const v = states.get(p).version;
        await hit(p, s);
        await wait(
          () => players.every((q) => states.get(q).version > v),
          'stand',
        );
      }
      await at(a, '.pt-outcome').waitFor();
    } else if (id === 'holdem-lab') {
      const s = '.ph-actions [data-shortcut=f]:enabled';
      const p = await actor(s);
      for (const q of players) {
        const v = states.get(q).view;
        check(
          v.seats.every((x, i) =>
            i === v.me ? x.cards?.length === 2 : x.cards === null,
          ),
          'private poker hands',
        );
      }
      const me = states.get(p).view.me;
      await hit(p, s);
      await wait(
        () => players.every((q) => states.get(q).view.seats[me].folded),
        'fold visible on both clients',
      );
    } else throw new Error('Missing online action for ' + id);
    await wait(
      () => players.every((p) => states.get(p).version > initial),
      'synchronized action',
    );
    await Promise.all(players.map(layout));
    result.synchronized = true;
    const seat = seats.get(a);
    sockets.delete(a);
    seats.delete(a);
    states.delete(a);
    await a.reload();
    await wait(
      () => seats.has(a) && states.get(a)?.seats.every((s) => s.online),
      'same-seat refresh',
    );
    check(seats.get(a) === seat, 'seat changed after reload');
    await at(a, '.play-bar').waitFor();
    result.reconnected = true;
  }
  try {
    const p = await open(mobile, theme, base + path);
    await rules(p);
    await lesson(p);
    if (online) await pair(p);
    else await solo(p);
    await layout(p);
    result.played = true;
    if (output && !online)
      await p.screenshot({ path: output, animations: 'disabled' });
  } catch (e) {
    result.failure = String(e)
      .split('\n')
      .slice(0, 9)
      .join(' ')
      .replace(/room=[A-Z0-9]+/g, 'room=…');
  } finally {
    for (const c of contexts) await c.close();
  }
  return result;
}

const [base, mode = 'solo', size = '390', theme = 'default', ...ids] =
  process.argv.slice(2);
const url = new URL(base);
if (
  !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
  url.origin !== base ||
  !['solo', 'online'].includes(mode) ||
  !['default', 'tech'].includes(theme) ||
  !Number.isInteger(+size) ||
  +size < 320
)
  throw new Error('Use a local origin, solo|online, width and default|tech.');
const online = mode === 'online';
const games = GAMES.filter(
  (g) => (!online || g.online) && (!ids.length || ids.includes(g.id)),
);
if (!games.length || ids.some((id) => !games.some((g) => g.id === id)))
  throw new Error('Unknown or unavailable game');
const cli = process.env.PLAYWRIGHT_CLI || 'playwright-cli';
const session = 'games-check-' + process.pid;
const dir = resolve(
  'output/playwright/games-check',
  mode + '-' + size + '-' + theme,
);
mkdirSync(dir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'games-'));
function run(...args) {
  const res = spawnSync(cli, ['-s=' + session, '--raw', ...args], {
    encoding: 'utf8',
    timeout: 110000,
  });
  if (res.error || res.status !== 0)
    throw res.error ?? new Error(res.stderr || res.stdout);
  return res.stdout;
}
try {
  run(
    'open',
    'about:blank',
    '--browser',
    process.env.PLAYWRIGHT_BROWSER || 'chrome',
  );
  for (const game of games) {
    const path = online ? game.online.href : game.href;
    const options = {
      base,
      id: game.id,
      correct: LESSONS[game.id].correct,
      path,
      online,
      width: +size,
      theme,
      output: process.env.GAME_SCREENSHOTS ? join(dir, game.id + '.png') : null,
    };
    const file = join(tmp, 'exercise.js');
    writeFileSync(
      file,
      'async page => (' +
        exercise.toString() +
        ')(page,' +
        JSON.stringify(options) +
        ')',
    );
    let result;
    try {
      result = JSON.parse(run('run-code', '--filename', file));
      if (!Array.isArray(result?.errors))
        throw new Error('Unexpected CLI output');
    } catch (e) {
      result = { path, failure: String(e).slice(0, 500) };
    }
    writeFileSync(
      join(dir, game.id + '.json'),
      JSON.stringify(result, null, 2) + '\n',
    );
    const ok = result.played && !result.failure && !result.errors.length;
    console.log(ok ? 'PASS' : 'FAIL', path, ok ? '' : JSON.stringify(result));
    if (!ok) process.exitCode = 1;
  }
} finally {
  run('close');
  rmSync(tmp, { recursive: true, force: true });
}
