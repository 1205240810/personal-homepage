'use client';
/* oxlint-disable nextjs/no-img-element -- Responsive WebP sizes exported from our illustration sheets. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Games own timers and Workers, so each opens in a fresh document. */
import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Clock3,
  PanelsTopLeft,
  Dices,
  ChessKnight,
  Shapes,
  Puzzle,
  Orbit,
  CalendarDays,
  Search,
  Shuffle,
  Users,
  X,
} from 'lucide-react';
import { GAMES, type GameDefinition, type GameId } from '@/lib/games/catalog';
import {
  ARCADE_GROUPS as groups,
  directoryUrl as filterUrl,
  type ArcadeFilters as Filters,
  type ArcadeMode as Mode,
} from '@/lib/games/room-navigation';
import { isGameKey } from './game-key';
import { RecentGames } from './recent-games';
import { ArcadeStick } from './arcade-stick';
import { SUNNY, SunnyLink } from './sunny-link';
import './arcade-directory.css';

const modes = {
  solo: { name: '单机', games: GAMES },
  online: { name: '联机对战', games: GAMES.filter((g) => g.online) },
  daily: { name: '今日挑战', games: GAMES.filter((g) => g.daily) },
};
const modeIds = Object.keys(modes) as Mode[];
const asMode = (value?: string | null): Mode =>
  modeIds.find((m) => m === value) ?? 'solo';
type Group = (typeof groups)[number];
const compactGroups = {
  牌桌与骰子: '牌桌',
  策略桌游: '桌游',
};
const icons = {
  全部: PanelsTopLeft,
  牌桌与骰子: Dices,
  棋类: ChessKnight,
  策略桌游: Shapes,
  解谜: Puzzle,
  模拟: Orbit,
};
const shelves: Record<GameId, [Exclude<Group, '全部'>, string, string?]> = {
  'holdem-lab': [
    '牌桌与骰子',
    '自定牌桌与对手，练习七选五，逐手回看下注。',
    'poker texas holdem 德州扑克 最佳五张 远洋',
  ],
  blackjack: [
    '牌桌与骰子',
    '要牌还是停牌？从星图的 24 道练习开始。',
    '二十一点 21点 Hi-Lo 记牌 观测台',
  ],
  sudoku: [
    '解谜',
    '240 道唯一解，记下候选数，通关后逐步复盘。',
    '逐步推理 幕后',
  ],
  yahtzee: ['牌桌与骰子', '五颗骰子，十三轮对弈，另有 16 道留骰练习。'],
  stud: ['牌桌与骰子', '先从 16 道读牌题热身，再与夜莺交手。'],
  'signal-pulse': ['解谜', '挑战 30 关和 12 幅星图，让相邻的灯归零。'],
  'circuit-repair': ['解谜', '旋转线路，让每个节点重新通电。', '主板复电'],
  'mech-sweeper': [
    '解谜',
    '读懂相邻读数，标记藏在舱内的故障。',
    'minesweeper 月面勘探',
  ],
  'fault-finder': ['解谜', '交叉比对行列读数，锁定每个故障模块。', '检修班次'],
  life: ['模拟', '画下细胞，观察它们生长、迁移和消亡。', '康威'],
  langton: ['模拟', '改变蚂蚁的转向规则，观察路径怎样形成。'],
  sand: ['模拟', '把沙、水、油和火倒进同一个世界。'],
  laser: ['解谜', '摆放反射镜与分光镜，让光线照亮所有目标。'],
  flow: ['解谜', '连接同色圆点，用互不交叉的线铺满棋盘。', '城市灯带'],
  hashi: ['解谜', '看数字搭桥，让所有小岛连成一片。', '群岛航线'],
  maze: [
    '解谜',
    '看迷宫现场生成，找出通往出口的捷径。',
    '逐风赛道 路线复盘 幕后',
  ],
  rulewords: ['解谜', '推动文字，改写墙壁、机甲和终点的规则。'],
  timeloop: ['解谜', '回到起点，和上几轮的自己配合开门。'],
  chess: ['棋类', '十档对手，另有战术题与残局练习。', '西洋棋'],
  go: ['棋类', '从九路到十九路，练习死活，也能完整对局。'],
  gomoku: [
    '棋类',
    '抢先连成五子，可选禁手或同屏对弈。',
    '落点评分 逐手复盘 幕后',
  ],
  hanami: ['策略桌游', '从 12 道分礼练习入门，争取七席青睐。', '花见小路'],
  quoridor: ['棋类', '向前走一步，或放一堵墙改变对手的路线。'],
  junqi: [
    '棋类',
    '练走法、排阵型，可选明棋或暗棋。',
    '陆战棋 山间铁路 走法练习',
  ],
  expedition: ['策略桌游', '沿五条商路远行，试试 12 份商队委托。'],
  bazaar: ['策略桌游', '在泉州港换货、赶驼队，算一算行商账单。'],
  glaze: ['策略桌游', '从窑口选取釉砖，拼出得分更高的照壁。'],
  brocade: ['策略桌游', '收集丝线，购入织品，经营自己的织坊。'],
};
const normalize = (v: string) =>
  v
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s’'·-]/g, '');
// Only the terms change while typing. Index the shelf once, including
// familiar names and the multiplayer and daily entry points.
const keywords = new Map(
  GAMES.map((game) => [
    game.id,
    normalize(
      [
        game.title,
        game.id,
        game.category,
        ...shelves[game.id],
        game.online?.title,
        game.online && '联机 双人',
        game.daily,
        game.daily && '今日挑战 每日题',
      ].join(' '),
    ),
  ]),
);
const sunnyKeywords = normalize(
  [SUNNY.title, SUNNY.format, SUNNY.aliases, SUNNY.pitch].join(' '),
);
function destination(game: GameDefinition, mode: Mode, fromExplore: boolean) {
  const params = new URLSearchParams();
  if (fromExplore) params.set('from', 'explore');
  if (mode === 'daily') params.set('mode', 'daily');
  return (
    (mode === 'online' ? game.online!.href : game.href) +
    (params.size ? '?' + params.toString() : '')
  );
}

type GameCard = {
  id: GameId | typeof SUNNY.id;
  title: string;
  href: string;
  pitch?: string;
  format: string;
  online?: { title: string; href: string };
  daily?: boolean;
};

function playRandom(cards: GameCard[]) {
  if (cards.length)
    location.assign(cards[Math.floor(Math.random() * cards.length)].href);
}

// Keep filter entries identifiable after a reload or a round trip into a game.
const filterState = (url: string | URL) => ({
  ...history.state,
  arcadeFilters: new URL(url, location.href).href,
});

function cleanFilters(
  mode: Mode,
  group?: string | null,
  query?: string | null,
): Filters {
  return {
    mode,
    group:
      groups.find(
        (g) =>
          g === group &&
          modes[mode].games.some((game) => shelves[game.id][0] === g),
      ) ?? '全部',
    query: query ?? '',
  };
}
function readFilters(): Filters {
  const url = new URL(location.href);
  // Preserve old bookmarks to the separate #solo / #online lists.
  const mode = asMode(url.hash.slice(1) || url.searchParams.get('mode'));
  return cleanFilters(
    mode,
    url.searchParams.get('group'),
    url.searchParams.get('q'),
  );
}

export function ArcadeDirectory({
  initialMode,
  initialGroup,
  initialQuery,
  fromExplore,
}: {
  initialMode?: string;
  initialGroup?: string;
  initialQuery?: string;
  fromExplore: boolean;
}) {
  const [filters, setFilters] = useState<Filters>(() =>
    cleanFilters(asMode(initialMode), initialGroup, initialQuery),
  );
  const search = useRef<HTMLInputElement>(null);
  const modeBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const restore = () => setFilters(readFilters());
    const url = new URL(location.href);
    const onTraversal = (event: Event) => {
      if (
        location.pathname !== url.pathname ||
        (new URLSearchParams(location.search).get('from') === 'explore') !==
          fromExplore
      )
        return;
      event.preventDefault();
      restore();
    };
    // The server-rendered field can be edited before React attaches onChange.
    // Adopt that edit once. Back/forward navigation still follows the URL.
    const input = search.current;
    if (input && input.value !== input.defaultValue) {
      if (input.value) url.searchParams.set('q', input.value);
      else url.searchParams.delete('q');
    }
    history.replaceState(filterState(url), '', url);
    restore();
    window.addEventListener('arcade:traverse', onTraversal);
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    return () => {
      window.removeEventListener('arcade:traverse', onTraversal);
      window.removeEventListener('popstate', restore);
      window.removeEventListener('hashchange', restore);
    };
  }, [fromExplore]);
  const update = (next: Filters, push = false) => {
    const url = filterUrl(next, fromExplore);
    if (push) history.pushState(filterState(url), '', url);
    else history.replaceState(filterState(url), '', url);
    setFilters(next);
  };
  const { mode, group, query } = filters;
  const options = groups.filter(
    (g) =>
      g === '全部' ||
      modes[mode].games.some((game) => shelves[game.id][0] === g),
  );
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  // The hosted game has its own rooms and no daily puzzle. Keep it separate
  // from the local mode counts and the random pool until explicitly searched.
  const sunnyMatch =
    terms.length > 0 &&
    mode !== 'daily' &&
    terms.every((term) => sunnyKeywords.includes(term));
  const sunnyResult = sunnyMatch && group === '全部';
  const searchResults = modes[mode].games.filter((game) => {
    const words = keywords.get(game.id)!;
    return terms.every((t) => words.includes(t));
  });
  const byGroup = (category: Group) =>
    category === '全部'
      ? searchResults
      : searchResults.filter((game) => shelves[game.id][0] === category);
  const matches = byGroup(group);
  const cards: GameCard[] = matches.map((game) => {
    const online = mode === 'online' ? game.online : undefined;
    return {
      id: game.id,
      title: online?.title ?? game.title,
      href: destination(game, mode, fromExplore),
      pitch:
        online?.pitch ?? (mode === 'daily' ? game.daily : shelves[game.id][1]),
      format: online?.format ?? game.estimatedDuration,
      online:
        mode === 'solo' && game.online
          ? {
              title: game.online.title,
              href: destination(game, 'online', fromExplore),
            }
          : undefined,
      daily: mode === 'solo' && !!game.daily,
    };
  });
  if (sunnyResult) cards.unshift(SUNNY);
  return (
    <>
      <header className="arcade-cover">
        <div className="arcade-title">
          <h1>游戏室</h1>
          <span className="arcade-kicker">
            徒手拆机甲 <i aria-hidden="true" /> ARCADE
          </span>
        </div>
        <div className="arcade-actions">
          <search className="arcade-search">
            <Search size={18} aria-hidden="true" />
            <input
              ref={search}
              type="search"
              aria-label="搜索游戏"
              placeholder="搜索游戏或玩法"
              enterKeyHint="search"
              value={query}
              onKeyDown={(e) => {
                if (!isGameKey(e.nativeEvent)) return;
                if (e.key === 'Escape' && query) {
                  e.preventDefault();
                  update({ ...filters, query: '' });
                }
                if (
                  e.key === 'Enter' &&
                  window.matchMedia?.('(pointer: coarse)').matches
                )
                  e.currentTarget.blur();
              }}
              onChange={(e) => update({ ...filters, query: e.target.value })}
            />
            {query && (
              <button
                type="button"
                aria-label="清空搜索"
                onClick={() => {
                  search.current?.focus();
                  update({ ...filters, query: '' });
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </search>
          <button
            type="button"
            className="arcade-shuffle"
            disabled={!cards.length}
            onClick={() => playRandom(cards)}
          >
            <Shuffle size={17} aria-hidden="true" /> 随机玩一款
          </button>
        </div>
      </header>
      <div className="arcade-tools" ref={modeBar}>
        <nav aria-label="游戏模式" className="arcade-modes">
          {modeIds.map((id) => {
            const next: Filters = { mode: id, group: '全部', query };
            return (
              <a
                key={id}
                href={filterUrl(next, fromExplore)}
                aria-current={id === mode ? 'page' : undefined}
                onClick={(e) => {
                  if (
                    e.defaultPrevented ||
                    e.button !== 0 ||
                    e.ctrlKey ||
                    e.metaKey ||
                    e.shiftKey ||
                    e.altKey
                  )
                    return;
                  e.preventDefault();
                  if (id !== mode) update(next, true);
                }}
              >
                {modes[id].name}
                <span>{modes[id].games.length}</span>
              </a>
            );
          })}
        </nav>
        <div className="arcade-summary">
          <RecentGames fromExplore={fromExplore} />
          <output
            className={terms.length || group !== '全部' ? undefined : 'sr-only'}
          >
            {cards.length} 款游戏
          </output>
          {!terms.length &&
            group === '全部' &&
            (mode === 'daily' ? (
              <span className="arcade-refresh">
                <CalendarDays size={16} aria-hidden="true" />
                每天零点换题
              </span>
            ) : (
              <SunnyLink />
            ))}
        </div>
      </div>
      <div className="arcade-collection">
        <div className="arcade-filters">
          <fieldset aria-label="游戏分类">
            {options.map((g) => {
              const Icon = icons[g];
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={group === g}
                  onClick={() => {
                    update({ ...filters, group: g });
                    // Switching a sticky category should reveal the first result.
                    const bar = modeBar.current;
                    if (bar && bar.getBoundingClientRect().top < 0)
                      bar.scrollIntoView({ block: 'start' });
                  }}
                >
                  <Icon size={17} aria-hidden="true" />
                  {g === '牌桌与骰子' || g === '策略桌游' ? (
                    <>
                      <span className="arcade-full">{g}</span>
                      <span className="arcade-short">{compactGroups[g]}</span>
                    </>
                  ) : (
                    g
                  )}
                  <span className="arcade-count">
                    {String(
                      byGroup(g).length + Number(g === '全部' && sunnyMatch),
                    ).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </fieldset>
          {mode === 'solo' && (
            <a className="arcade-behind" href="/games/behind">
              游戏幕后 <ArrowUpRight size={15} />
            </a>
          )}
        </div>
        <section aria-label={modes[mode].name}>
          {matches.length > 0 && mode === 'online' && (
            <p className="arcade-help">
              选好游戏后创建房间，或输入朋友发来的六位房间码。
            </p>
          )}
          {cards.length ? (
            <ul className="arcade-grid">
              {cards.map((game, i) => (
                <li key={game.id}>
                  <article className="arcade-print">
                    <picture className="arcade-picture">
                      <source
                        media="(max-width: 600px)"
                        srcSet={`/art/arcade/atlas/${game.id}-sm.webp`}
                      />
                      <img
                        src={'/art/arcade/atlas/' + game.id + '-sm.webp'}
                        srcSet={`/art/arcade/atlas/${game.id}-sm.webp 384w, /art/arcade/atlas/${game.id}.webp 750w`}
                        sizes="(max-width: 840px) 44vw, (max-width: 1040px) 29vw, (max-width: 1440px) 23vw, 335px"
                        alt=""
                        decoding="async"
                        width="750"
                        height="500"
                        loading={i < 3 ? 'eager' : 'lazy'}
                        fetchPriority={i < 3 ? 'auto' : 'low'}
                      />
                    </picture>
                    <div className="arcade-caption">
                      <h2>
                        <a className="arcade-open" href={game.href}>
                          {game.title}
                          <ArrowUpRight size={19} aria-hidden="true" />
                        </a>
                      </h2>
                      <p>{game.pitch}</p>
                      <div className="arcade-meta">
                        <span>
                          {game.id === SUNNY.id || mode === 'online' ? (
                            <Users size={14} aria-hidden="true" />
                          ) : (
                            <Clock3 size={14} aria-hidden="true" />
                          )}
                          {game.format}
                        </span>
                        {game.online && (
                          <a
                            className="arcade-online"
                            aria-label={game.online.title + '，进入联机房间'}
                            href={game.online.href}
                          >
                            <Users size={14} aria-hidden="true" />
                            联机
                          </a>
                        )}
                        {game.daily && (
                          <a
                            className="arcade-online"
                            aria-label={game.title + '，每日题'}
                            href={
                              game.href +
                              (fromExplore ? '&' : '?') +
                              'mode=daily'
                            }
                          >
                            <CalendarDays size={14} aria-hidden="true" />
                            每日题
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <div className="arcade-empty">
              <ArcadeStick />
              <p>当前分类里没有匹配的游戏。</p>
              <button
                type="button"
                onClick={() =>
                  update({ mode: 'solo', group: '全部', query: '' })
                }
              >
                查看全部游戏
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
