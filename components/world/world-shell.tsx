/* oxlint-disable nextjs/no-html-link-for-pages -- Leaving Phaser needs full document navigation and a fresh game on return. */
'use client';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Map,
  MapPin,
  MapPinOff,
  Footprints,
  Joystick,
  House,
  ChevronRight,
  ChevronUp,
  CircleHelp,
  FolderGit2,
  UserRound,
  LoaderCircle,
  X,
  Menu,
  Gamepad2,
} from 'lucide-react';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { VirtualJoystick } from '@/components/world/virtual-joystick';
import {
  Popover,
  PopoverTrigger,
  PopoverTitle,
  PopoverContent,
} from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { SCENES, CHAPTERS, getScene } from '@/lib/world/registry';
import type {
  GameHandle,
  InteractionNode,
  WorldAction,
  WorldSnapshot,
} from '@/lib/world/types';
import type { Article, ArticleSummary } from '@/lib/content/source';
import { ArticleView, ProfileView } from './archive-reader';
import { MusicControl } from './music-control';
import { ProjectsView } from './projects-view';
import { MiniGameView, GAME_TITLES } from './mini-games';
import { WorldAtlas } from './world-atlas';
import { PrivateVault } from './private-vault';
import {
  Waypoints,
  WaypointIcon,
  waypointName,
  visibleStops,
  type MarkerHandle,
} from './waypoints';
import type { MiniGameId } from '@/lib/world/types';
import './expedition.css';
import './exploration.css';

type Panel =
  | 'vault'
  | 'directory'
  | 'article'
  | 'profile'
  | 'education'
  | 'honors'
  | 'experience'
  | 'graduate-log'
  | 'projects'
  | 'game'
  | null;
export default function WorldShell({
  posts,
  preview,
}: {
  posts: ArticleSummary[];
  preview: boolean;
}) {
  const mount = useRef<HTMLDivElement>(null),
    game = useRef<GameHandle | null>(null);
  const [ready, setReady] = useState(false),
    [loadingScene, setLoadingScene] = useState<string | null>(null),
    [error, setError] = useState(''),
    [sceneId, setSceneId] = useState('hub'),
    [near, setNear] = useState<InteractionNode | null>(null),
    [blueprint, setBlueprint] = useState(false),
    [panel, setPanel] = useState<Panel>(null),
    [chapter, setChapter] = useState('all'),
    [tag, setTag] = useState('all'),
    [query, setQuery] = useState(''),
    [article, setArticle] = useState<Article | null>(null),
    [articleError, setArticleError] = useState(''),
    [snapshot, setSnapshot] = useState<WorldSnapshot | null>(null),
    [notice, setNotice] = useState(''),
    [miniGame, setMiniGame] = useState<MiniGameId>('circuit'),
    [help, setHelp] = useState(false),
    [pins, setPins] = useState(true);
  const [stopsOpen, setStopsOpen] = useState(false);
  const [travel, setTravel] = useState<{
    moving: boolean;
    targetId: string | null;
  }>({ moving: false, targetId: null });
  const motion = useRef(travel),
    markers = useRef<MarkerHandle>(null),
    pendingArcade = useRef(false),
    focusAfterTravel = useRef(false);
  const [articleOrigin, setArticleOrigin] = useState<Panel>(null);
  const scroll = useRef(0),
    sheet = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPad, setShowPad] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [leavingArcade, setLeavingArcade] = useState(false);
  const available = ready && !loadingScene && !leavingArcade && !error;
  const openArcade = useCallback(() => {
    game.current?.setDirection({ x: 0, y: 0 });
    // pause() resets keyboard/touch input and saves the exact scene position
    // before a full-page navigation. The game room returns to /explore.
    game.current?.pause(true);
    setMenuOpen(false);
    setLeavingArcade(true);
    window.location.assign('/games?from=explore');
  }, []);
  useEffect(() => {
    const restore = () => setLeavingArcade(false);
    // Browser Back can restore this document from the back/forward cache.
    // Clear the departure state so it resumes rather than staying frozen.
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);
  useEffect(() => {
    const query = matchMedia(
      '(max-width: 700px), (pointer: coarse) and (max-width: 1100px), (max-height: 500px) and (max-width: 1000px)',
    );
    const sync = () => {
      setCompact(query.matches);
      setMenuOpen(false);
      game.current?.setDirection({ x: 0, y: 0 });
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const actionRef = useRef<(action: WorldAction) => void>(() => {}),
    abortRef = useRef<AbortController | null>(null);
  const openArticle = useCallback((id: string) => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setPanel('article');
    setArticle(null);
    setArticleError('');
    fetch(`/api/content/${encodeURIComponent(id)}`, { signal: ac.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error('这篇记录暂时无法打开。');
        return r.json() as Promise<{ article: Article }>;
      })
      .then((d) => {
        if (!ac.signal.aborted) setArticle(d.article);
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setArticleError(e.message);
      });
  }, []);
  const dispatch = useCallback(
    (action: WorldAction) => {
      setMenuOpen(false);
      setHelp(false);
      setStopsOpen(false);
      setArticleOrigin(null);
      setBlueprint(false);
      if (action.type === 'open-vault') {
        setPanel('vault');
        return;
      }
      if (action.type === 'open-projects') {
        setPanel('projects');
        return;
      }
      if (action.type === 'open-arcade') {
        openArcade();
        return;
      }
      if (action.type === 'open-game') {
        setMiniGame(action.game);
        setPanel('game');
        return;
      }
      if (action.type === 'discover') {
        setNotice(
          action.discovery === 'sleepy-eye'
            ? '小模型眨了眨眼：今天也辛苦了。'
            : '找到一位毛茸茸的值班员。它似乎比你更熟悉这里。',
        );
        return;
      }
      if (action.type === 'activate-armor') {
        setNotice('小模型的装甲打开了，桌上的指示灯亮了起来。');
        return;
      }
      if (action.type === 'open-collection') {
        setQuery('');
        setChapter(action.chapter || 'all');
        setTag('all');
        setPanel('directory');
      } else if (action.type === 'open-content') {
        if (
          [
            'profile',
            'education',
            'honors',
            'experience',
            'graduate-log',
          ].includes(action.contentId)
        )
          setPanel(action.contentId as Panel);
        else openArticle(action.contentId);
      } else if (action.type === 'enter-scene') {
        setBlueprint(false);
        setPanel(null);
        game.current?.pause(false);
        game.current?.enter(action.sceneId, action.spawnId);
      }
    },
    [openArticle, openArcade],
  );
  useLayoutEffect(() => {
    actionRef.current = dispatch;
  }, [dispatch]);
  useEffect(() => {
    let disposed = false;
    import('@/lib/world/engine')
      .then(({ createWorld }) => {
        if (disposed || !mount.current) return;
        const requestedScene = new URLSearchParams(location.search).get(
          'scene',
        );
        let initialNavigationDone = false;
        game.current = createWorld(mount.current, {
          onAction: (a) => actionRef.current(a),
          onScene: (id) => {
            setSceneId(id);
            setNotice('');
          },
          onProjection: (view) => {
            markers.current?.project(view);
            if (
              view.moving !== motion.current.moving ||
              view.targetId !== motion.current.targetId
            ) {
              motion.current = { moving: view.moving, targetId: view.targetId };
              setTravel(motion.current);
            }
          },
          onNear: setNear,
          onState: setSnapshot,
          onReady: () => {
            setReady(true);
            setLoadingScene(null);
            if (initialNavigationDone) return;
            initialNavigationDone = true;
            if (
              !requestedScene ||
              requestedScene === 'vault' ||
              !SCENES.some((s) => s.id === requestedScene)
            )
              return;
            // A deep link sets only the starting room. Reload and Back should
            // resume the latest saved position, including returns from games.
            const url = new URL(location.href);
            url.searchParams.delete('scene');
            history.replaceState(history.state, '', url);
            if (requestedScene !== game.current?.snapshot().sceneId) {
              queueMicrotask(() => {
                if (!disposed) game.current?.enter(requestedScene);
              });
            }
          },
          onLoading: (id) => {
            focusAfterTravel.current = true;
            setLoadingScene(id);
            setNotice('');
          },
          onError: (message) => {
            setError(message);
            if (message) {
              pendingArcade.current = false;
              setLoadingScene(null);
            }
          },
          onNotice: setNotice,
        });
      })
      .catch(() => setError('探索画面暂时无法启动，你仍然可以从目录阅读。'));
    return () => {
      disposed = true;
      abortRef.current?.abort();
      game.current?.destroy();
      game.current = null;
    };
  }, []);
  useEffect(() => {
    game.current?.pause(
      !!panel || blueprint || help || leavingArcade || menuOpen || stopsOpen,
    );
    if (!panel) abortRef.current?.abort();
  }, [panel, blueprint, help, ready, menuOpen, stopsOpen, leavingArcade]);
  useEffect(() => {
    if (!available || panel || blueprint || help || menuOpen || stopsOpen)
      return;
    if (pendingArcade.current && sceneId === 'graduate') {
      pendingArcade.current = false;
      game.current?.walkTo('arcade-terminal', false);
    }
    // Restore movement after a room change, once the map has returned focus.
    if (focusAfterTravel.current) {
      focusAfterTravel.current = false;
      mount.current?.focus({ preventScroll: true });
    }
  }, [available, sceneId, panel, blueprint, help, menuOpen, stopsOpen]);
  const stop = useCallback(() => {
    pendingArcade.current = false;
    game.current?.cancelWalk();
    mount.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('[data-slot=popover-content][data-open]'))
        return;
      if (e.key === 'Escape' && menuOpen && !e.defaultPrevented) {
        setMenuOpen(false);
        document.querySelector<HTMLButtonElement>('.exp-menu')?.focus();
        return;
      }
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        panel ||
        help ||
        menuOpen ||
        stopsOpen
      )
        return;
      if (
        e.target instanceof Element &&
        e.target.closest(
          'input,textarea,select,[contenteditable=true],[data-slot=popover-content]',
        )
      )
        return;
      if (e.code === 'KeyM' && available) {
        e.preventDefault();
        setBlueprint((v) => !v);
      } else if (e.key === 'Escape' && !blueprint) stop();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [panel, blueprint, help, menuOpen, stopsOpen, stop, available]);
  useLayoutEffect(() => {
    if (panel === 'article' && sheet.current) sheet.current.scrollTop = 0;
  }, [panel, article]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(id);
  }, [notice]);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const scene = getScene(sceneId),
    filtered = posts.filter(
      (p) =>
        (chapter === 'all' || p.chapter === chapter) &&
        (tag === 'all' || p.tags.includes(tag)) &&
        terms.every((term) =>
          [p.title, p.summary, p.date, ...p.tags]
            .join(' ')
            .toLowerCase()
            .includes(term),
        ),
    );
  const tags = [
    ...new Set(
      posts
        .filter((p) => chapter === 'all' || p.chapter === chapter)
        .flatMap((p) => p.tags),
    ),
  ];
  const enter = (id: string) => {
    setBlueprint(false);
    setPanel(null);
    game.current?.pause(false);
    const returnTo = scene.returnTo;
    game.current?.enter(
      id,
      id === returnTo?.sceneId ? returnTo.spawnId : undefined,
    );
  };
  const close = () => {
    setPanel(null);
    setArticleOrigin(null);
    setArticleError('');
  };
  const walk = (id: string, interactOnArrival = true) => {
    if (!available) return;
    setStopsOpen(false);
    setNotice('');
    game.current?.pause(false);
    game.current?.walkTo(id, interactOnArrival);
    requestAnimationFrame(() => mount.current?.focus({ preventScroll: true }));
  };
  const destination =
    scene.nodes.find((n) => n.id === travel.targetId)?.label ?? '';
  const stops = visibleStops(scene).map((n) => (
    <button
      key={n.id}
      disabled={!available}
      data-selected={travel.targetId === n.id}
      onClick={() => walk(n.id)}
    >
      <WaypointIcon node={n} />
      {waypointName(n)}
    </button>
  ));
  const links = (
    <>
      <button onClick={() => dispatch({ type: 'open-collection' })}>
        <BookOpen size={17} />
        文章
      </button>
      <button onClick={() => dispatch({ type: 'open-projects' })}>
        <FolderGit2 size={17} />
        作品
      </button>
      <button onClick={openArcade}>
        <Gamepad2 size={17} />
        游戏室
      </button>
      <button
        onClick={() => dispatch({ type: 'open-content', contentId: 'profile' })}
      >
        <UserRound size={17} />
        档案
      </button>
    </>
  );
  const readFromPanel = (id: string) => {
    scroll.current = sheet.current?.scrollTop ?? 0;
    setArticleOrigin(panel);
    openArticle(id);
  };
  const backToList = () => {
    abortRef.current?.abort();
    setPanel(articleOrigin ?? 'directory');
    setArticleOrigin(null);
    requestAnimationFrame(() => {
      if (sheet.current) sheet.current.scrollTop = scroll.current;
    });
  };
  const panelTitles: Record<string, string> = {
    profile: '个人档案',
    education: '教育与经历',
    honors: '荣誉记录',
    experience: '集训经历',
    'graduate-log': '阶段记录',
  };
  return (
    <main
      className={`world-shell expedition ${blueprint ? 'is-blueprint' : ''} ${compact ? 'is-compact' : ''} ${showPad ? 'has-direction-pad' : ''}`}
      aria-label="沉睡机甲档案馆"
    >
      <header className="exp-head">
        <div className="exp-location">
          <a
            href="/"
            className="exp-home"
            aria-label="返回首页"
            title="返回首页"
          >
            <House size={20} />
          </a>
          <div>
            <span>{scene.id === 'hub' ? 'FIELD GUIDE' : scene.en}</span>
            <h1>{scene.id === 'hub' ? '环行栈道' : scene.title}</h1>
          </div>
        </div>
        <div
          className="exp-head-actions"
          onBlur={(e) => {
            if (
              !e.currentTarget.contains(e.relatedTarget as Node) &&
              !(
                e.relatedTarget instanceof Element &&
                e.relatedTarget.closest('[data-slot=popover-content]')
              )
            )
              setMenuOpen(false);
          }}
        >
          {scene.returnTo && (
            <button
              className="exp-return"
              disabled={!!loadingScene}
              onClick={() => enter(scene.returnTo!.sceneId)}
            >
              <ArrowLeft size={17} />
              回到{scene.returnTo.sceneId === 'hub' ? '栈道' : '旧纸库'}
            </button>
          )}
          <nav className="exp-direct" aria-label="内容直达">
            {links}
          </nav>
          <button
            className="exp-menu"
            aria-expanded={menuOpen}
            aria-controls="exp-menu"
            aria-label={menuOpen ? '关闭导航' : '打开导航'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <div id="exp-menu" className="exp-settings" data-open={menuOpen}>
            <nav aria-label="快捷导航">{links}</nav>
            <a className="exp-workbench" href="/workbench">
              <ArrowUpRight size={17} />
              工作台
            </a>
            <ThemeSwitcher />
            <MusicControl reading={!!panel} />
          </div>
        </div>
      </header>
      {menuOpen && (
        <button
          className="exp-dismiss"
          aria-label="收起导航"
          tabIndex={-1}
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="exp-stage">
        <div
          className="exp-backdrop"
          style={{ backgroundImage: 'url("' + scene.art + '")' }}
          aria-hidden
        />
        <div className="exp-frame">
          <div
            ref={mount}
            className={`game-mount ${ready ? 'is-ready' : ''}`}
            role="application"
            aria-label="机甲探索。方向键或 WASD 移动，空格、回车或 E 互动，M 打开地图，Esc 停止自动行走。"
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The application receives movement and interaction keys.
            tabIndex={0}
          />
          <Waypoints
            ref={markers}
            scene={scene}
            near={near?.id}
            target={travel.targetId}
            walk={walk}
            hidden={!pins || !available || !!panel || blueprint}
          />
        </div>
        {compact && showPad && available && !panel && !blueprint && (
          <div className="exp-stick">
            <VirtualJoystick onChange={(v) => game.current?.setDirection(v)} />
          </div>
        )}
        {available && !panel && !blueprint && (
          <div className="exp-feedback">
            {notice && <output className="exp-toast">{notice}</output>}
            {travel.moving ? (
              <button className="exp-stop" onClick={stop}>
                <Footprints size={18} />
                {destination ? '前往' + destination : '行走中'}
                <span>停止</span>
                <X size={15} />
              </button>
            ) : near ? (
              <button
                className="exp-interact"
                onClick={() => {
                  mount.current?.focus({ preventScroll: true });
                  game.current?.interact();
                }}
              >
                <WaypointIcon node={near} />
                <span>
                  {near.action.type === 'enter-scene' &&
                  near.category !== 'exit'
                    ? '进入'
                    : ''}
                  {waypointName(near)}
                  <small>{near.hint}</small>
                </span>
                <kbd>空格</kbd>
                <ChevronRight size={17} />
              </button>
            ) : null}
          </div>
        )}
        {(!ready || loadingScene || leavingArcade) && !error && (
          <output className="exp-loading">
            <LoaderCircle size={18} />
            {leavingArcade
              ? '正在进入游戏室'
              : loadingScene
                ? '正在进入' + getScene(loadingScene).title
                : '正在打开机甲地图'}
          </output>
        )}
        {error && (
          <div className="exp-error" role="alert">
            {error}
            <button onClick={() => location.reload()}>重新加载</button>
            <button onClick={() => dispatch({ type: 'open-collection' })}>
              打开文章
            </button>
          </div>
        )}
      </div>
      <footer className="exp-dock">
        <div className="exp-tools">
          <Popover open={help} onOpenChange={setHelp}>
            <PopoverTrigger aria-label="操作说明" title="操作说明">
              <CircleHelp size={20} />
            </PopoverTrigger>
            <PopoverContent
              className="exp-popup exp-guide"
              align="start"
              side="top"
            >
              <PopoverTitle>怎么探索</PopoverTitle>
              <p>
                点地面行走。点场景标记或下方目的地，角色会走过去并自动互动。途中可改点别处，或按
                Esc 停下。
              </p>
              <p>
                点「地图」直接换舱或看内容。进入舱室后，点上方的「回到栈道」就能回到舱门外。
              </p>
              {compact && (
                <p>
                  打开摇杆后，拖动控制方向，推得越远走得越快。靠近物件时，点出现的操作按钮。
                </p>
              )}
              <dl>
                <dt>移动</dt>
                <dd>方向键 / WASD</dd>
                <dt>快走</dt>
                <dd>按住 Shift</dd>
                <dt>互动</dt>
                <dd>空格 / 回车 / E</dd>
                <dt>地图</dt>
                <dd>M</dd>
                <dt>停下或关闭</dt>
                <dd>Esc</dd>
              </dl>
              <p>
                探索进度保存在当前浏览器。留意没有标记的小物件，也许会有发现。
              </p>
            </PopoverContent>
          </Popover>
          <button
            aria-label={pins ? '隐藏场景标记' : '显示场景标记'}
            title={pins ? '隐藏场景标记' : '显示场景标记'}
            aria-pressed={pins}
            onClick={() => setPins((v) => !v)}
          >
            {pins ? <MapPin size={19} /> : <MapPinOff size={19} />}
          </button>
          {compact && (
            <button
              aria-label={showPad ? '收起摇杆' : '打开摇杆'}
              aria-pressed={showPad}
              onClick={() => {
                game.current?.setDirection({ x: 0, y: 0 });
                setShowPad((v) => !v);
              }}
            >
              <Joystick size={20} />
            </button>
          )}
          <small>点地面行走 · 空格互动</small>
        </div>
        <nav className="exp-stops" aria-label="步行目的地">
          <span>
            <Footprints size={16} />
            走到
          </span>
          {stops}
        </nav>
        <Popover open={stopsOpen} onOpenChange={setStopsOpen}>
          <PopoverTrigger className="exp-stops-toggle" disabled={!available}>
            <Footprints size={18} />
            走到
            <ChevronUp size={14} />
          </PopoverTrigger>
          <PopoverContent className="exp-popup exp-walk-pop" side="top">
            <PopoverTitle>走到哪里？</PopoverTitle>
            {stops}
          </PopoverContent>
        </Popover>
        <button
          className="exp-map"
          aria-label="探索地图"
          aria-keyshortcuts="M"
          disabled={!available}
          onClick={() => setBlueprint(true)}
        >
          <Map size={20} />
          地图<kbd>M</kbd>
        </button>
      </footer>
      {blueprint && (
        <WorldAtlas
          posts={posts}
          snapshot={snapshot}
          onClose={() => setBlueprint(false)}
          onAction={dispatch}
          onWalkToArcade={() => {
            setBlueprint(false);
            if (scene.id === 'graduate') walk('arcade-terminal', false);
            else {
              pendingArcade.current = true;
              enter('graduate');
            }
          }}
        />
      )}

      <Sheet
        open={panel !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <SheetContent
          ref={sheet}
          className={`directory-sheet ${panel === 'article' || panel === 'vault' ? 'reader-sheet' : panel === 'game' ? 'game-sheet' : ''}`}
          showCloseButton={false}
        >
          <div className="panel-heading">
            {panel === 'article' && articleOrigin && (
              <button className="exp-back-list" onClick={backToList}>
                <ArrowLeft size={16} />
                返回{articleOrigin === 'directory' ? '文章目录' : '档案'}
              </button>
            )}
            <span className="eyebrow">
              {panel === 'directory'
                ? 'THE ARCHIVE'
                : panel === 'article'
                  ? 'A PAGE FROM THE ARCHIVE'
                  : panel === 'projects'
                    ? 'THE WORK STUDIO'
                    : panel === 'game'
                      ? 'AFTER HOURS'
                      : 'AT HOME'}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={close}
              aria-label="关闭面板，返回探索"
            >
              <X />
            </Button>
          </div>
          {panel === 'directory' ? (
            <>
              <SheetTitle className="panel-title">文章</SheetTitle>
              <SheetDescription>算法、工程与代码之外的生活。</SheetDescription>
              <div className="world-search">
                <input
                  type="search"
                  aria-label="搜索目录文章"
                  placeholder="搜索标题、主题或年份"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <output aria-live="polite">{filtered.length} 篇</output>
              </div>
              <Tabs
                value={chapter}
                onValueChange={(v) => {
                  setChapter(String(v));
                  setTag('all');
                }}
              >
                <TabsList className="directory-tabs" variant="line">
                  <TabsTrigger value="all">全部</TabsTrigger>
                  {CHAPTERS.map((c) => (
                    <TabsTrigger value={c.id} key={c.id}>
                      {c.title}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              {tags.length > 0 && (
                <Collapsible open={themesOpen} onOpenChange={setThemesOpen}>
                  <CollapsibleTrigger className="directory-theme-trigger">
                    主题：{tag === 'all' ? '全部主题' : tag}
                    <span>{themesOpen ? '收起' : '筛选'}</span>
                  </CollapsibleTrigger>
                  <CollapsibleContent keepMounted>
                    <div className="tag-filters">
                      <button
                        data-active={tag === 'all'}
                        onClick={() => {
                          setTag('all');
                          setThemesOpen(false);
                        }}
                      >
                        全部主题
                      </button>
                      {tags.map((t) => (
                        <button
                          data-active={tag === t}
                          key={t}
                          onClick={() => {
                            setTag(t);
                            setThemesOpen(false);
                          }}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}
              <div className="article-list">
                {filtered.map((p, i) => (
                  <button
                    className="article-item"
                    key={p.id}
                    onClick={() => readFromPanel(p.id)}
                  >
                    <small>
                      {String(i + 1).padStart(2, '0')} / {p.date}
                      {p.status === 'draft' ? ' · 草稿' : ''}
                    </small>
                    <h3>
                      {p.title}
                      <ArrowUpRight size={16} />
                    </h3>
                    <p>{p.summary}</p>
                    <span className="article-tags">
                      {p.tags.join(' / ')} · {p.readingMinutes} 分钟
                    </span>
                  </button>
                ))}
                {filtered.length === 0 && (
                  <div className="empty-message">
                    没有符合条件的文章。
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setTag('all');
                        setChapter('all');
                      }}
                    >
                      显示全部文章
                    </button>
                  </div>
                )}
              </div>
              <div className="directory-bottom">
                <a href="/archive">
                  独立文章目录
                  <ArrowUpRight size={13} />
                </a>
                <button onClick={() => setPanel('profile')}>
                  个人档案
                  <ArrowUpRight size={13} />
                </button>
              </div>
              {preview && (
                <p className="preview-note">
                  含 {posts.filter((p) => p.status === 'draft').length}{' '}
                  篇待核对草稿 · 仅用于私有预览
                </p>
              )}
            </>
          ) : panel === 'vault' ? (
            <>
              <SheetTitle className="sr-only">私藏室</SheetTitle>
              <SheetDescription className="sr-only">
                需要本人账号与独立密码的私人档案。
              </SheetDescription>
              <PrivateVault
                onEnter={
                  sceneId === 'vault'
                    ? undefined
                    : () => {
                        setPanel(null);
                        game.current?.pause(false);
                        game.current?.enter('vault');
                      }
                }
                onLock={() => {
                  setPanel(null);
                  if (sceneId === 'vault') {
                    game.current?.pause(false);
                    game.current?.enter('undergraduate', 'private-door');
                  }
                }}
              />
            </>
          ) : panel === 'projects' ? (
            <>
              <SheetTitle className="panel-title">GitHub 项目</SheetTitle>
              <SheetDescription>
                项目说明、源码与可以直接打开的演示。
              </SheetDescription>
              <ProjectsView />
            </>
          ) : panel === 'game' ? (
            <>
              <SheetTitle className="panel-title">
                {GAME_TITLES[miniGame]}
              </SheetTitle>
              <SheetDescription className="sr-only">
                小游戏进行时人物暂停，关闭后回到原来的位置。
              </SheetDescription>
              <MiniGameView
                key={miniGame}
                game={miniGame}
                best={snapshot?.games[miniGame]}
                onComplete={(moves) =>
                  game.current?.completeGame(miniGame, moves)
                }
              />
            </>
          ) : panel === 'article' ? (
            <>
              <SheetTitle className="sr-only">
                {article?.title || '读取文章'}
              </SheetTitle>
              <SheetDescription className="sr-only">
                文章阅读，关闭后回到原来的探索位置。
              </SheetDescription>
              {article ? (
                <ArticleView article={article} embedded />
              ) : articleError ? (
                <div className="reader-status" role="alert">
                  {articleError}
                  <button onClick={() => setPanel('directory')}>
                    返回目录
                  </button>
                </div>
              ) : (
                <output className="reader-status">
                  <LoaderCircle />
                  正在展开这页记录
                </output>
              )}
            </>
          ) : (
            <>
              <SheetTitle className="profile-panel-title">
                {panelTitles[panel || 'profile']}
              </SheetTitle>
              <SheetDescription className="sr-only">
                从场景物件中发现的个人档案。
              </SheetDescription>
              <ProfileView
                section={panel || 'profile'}
                onArticle={readFromPanel}
              />
            </>
          )}
        </SheetContent>
      </Sheet>
    </main>
  );
}
