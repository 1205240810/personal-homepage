'use client';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Layers3,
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
import { WalkerPortrait } from './start-screen';
import type { MiniGameId } from '@/lib/world/types';
import './mobile-explore.css';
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
    [intro, setIntro] = useState(true);
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPad, setShowPad] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [leavingArcade, setLeavingArcade] = useState(false);
  const openArcade = useCallback(() => {
    game.current?.setDirection({ x: 0, y: 0 });
    // pause() resets keyboard/touch input and saves the exact scene position
    // before a full-page navigation. The game room returns to /explore.
    game.current?.pause(true);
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
  actionRef.current = (action) => {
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
  };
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
          onScene: setSceneId,
          onNear: setNear,
          onState: setSnapshot,
          onReady: () => {
            setReady(true);
            setLoadingScene(null);
            if (
              !initialNavigationDone &&
              requestedScene &&
              requestedScene !== 'vault' &&
              SCENES.some((s) => s.id === requestedScene)
            ) {
              initialNavigationDone = true;
              queueMicrotask(() => {
                if (!disposed) game.current?.enter(requestedScene);
              });
            }
          },
          onLoading: setLoadingScene,
          onError: (message) => {
            setError(message);
            if (message) setLoadingScene(null);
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
      !!panel || blueprint || help || leavingArcade || (compact && menuOpen),
    );
    if (!panel) abortRef.current?.abort();
  }, [panel, blueprint, help, ready, compact, menuOpen, leavingArcade]);
  useEffect(() => {
    if (panel || blueprint) setMenuOpen(false);
  }, [panel, blueprint]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (
        e.code === 'KeyM' &&
        !panel &&
        !e.repeat &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !help
      ) {
        e.preventDefault();
        setBlueprint((x) => !x);
      }
      if (e.key === 'Escape' && !panel) setBlueprint(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [panel, help]);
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
  useEffect(() => {
    const timer = setTimeout(() => setIntro(false), 7500);
    return () => clearTimeout(timer);
  }, []);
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
  const interact = () => game.current?.interact();
  const close = () => {
    setPanel(null);
    setArticleError('');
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
      className={`world-shell ${blueprint ? 'is-blueprint' : ''} ${compact ? 'is-compact' : ''} ${showPad ? 'has-direction-pad' : ''}`}
      aria-label="沉睡机甲档案馆，可选的探索模式"
    >
      <div
        className="world-art"
        style={{ backgroundImage: `url("${scene.art}")` }}
        aria-hidden="true"
      />
      <div
        ref={mount}
        className={`game-mount ${ready ? 'is-ready' : ''}`}
        role="application"
        aria-label="用方向键或 WASD 移动，E 或回车与附近物件互动，M 打开机甲拆解图。也可点击目录直接阅读。"
        tabIndex={0}
      />
      <div className="world-vignette" />
      <Collapsible
        open={!compact || menuOpen}
        onOpenChange={setMenuOpen}
        render={<header className="world-header" />}
      >
        <a className="wordmark" href="/" aria-label="回到首页">
          <WalkerPortrait />
          <span>
            徒手拆机甲<small>THE MECHA ARCHIVE</small>
          </span>
        </a>
        <CollapsibleTrigger className="world-menu-toggle">
          <Menu size={19} />
          <span>目录</span>
        </CollapsibleTrigger>
        <CollapsibleContent keepMounted className="world-navigation">
          <nav aria-label="主导航">
            <Button
              variant="ghost"
              className="nav-button"
              render={<a href="/archive" />}
              nativeButton={false}
              onClick={(event) => {
                event.preventDefault();
                setQuery('');
                setChapter('all');
                setTag('all');
                setPanel('directory');
              }}
            >
              <BookOpen size={15} />
              文章
            </Button>
            <Button
              variant="ghost"
              className="nav-button"
              render={<a href="/projects" />}
              nativeButton={false}
              onClick={(event) => {
                event.preventDefault();
                setPanel('projects');
              }}
            >
              <FolderGit2 size={15} />
              项目
            </Button>
            <Button variant="ghost" className="nav-button" onClick={openArcade}>
              <Gamepad2 size={15} />
              游戏室
            </Button>
            <Button
              variant="ghost"
              className="nav-button"
              render={<a href="/about" />}
              nativeButton={false}
              onClick={(event) => {
                event.preventDefault();
                setPanel('profile');
              }}
            >
              <UserRound size={15} />
              关于
            </Button>
            <a className="direct-home-link" href="/workbench">
              返回工作台 ↗
            </a>
            <ThemeSwitcher />
            <MusicControl reading={!!panel} />
          </nav>
        </CollapsibleContent>
      </Collapsible>
      {!blueprint && (
        <>
          <h1 className="sr-only">{scene.title}</h1>
          {scene.returnTo && (
            <button
              className="room-return"
              disabled={!!loadingScene}
              onClick={() => enter(scene.returnTo!.sceneId)}
            >
              <ArrowLeft size={15} />
              回到
              {scene.returnTo.sceneId === 'hub'
                ? '环行栈道'
                : getScene(scene.returnTo.sceneId).title}
            </button>
          )}
          <output className="sr-only" aria-live="polite">
            {ready && !loadingScene && near && !panel
              ? `附近：${near.label}，按 E 或回车互动`
              : ''}
          </output>
          {ready && !loadingScene && !leavingArcade && near && !panel && (
            <button className="interaction-prompt" onClick={interact}>
              <kbd>E</kbd>
              <span>
                <strong>{near.label}</strong>
                <small>{near.hint}</small>
              </span>
              <ArrowUpRight size={17} />
            </button>
          )}
          {notice && (
            <div className="world-notice" role="status">
              {notice}
              {notice.includes('装甲') && (
                <button onClick={() => game.current?.skip()}>跳过动画</button>
              )}
            </div>
          )}
          {(!ready || loadingScene || leavingArcade) && !error && (
            <output className="world-loading" aria-live="polite">
              <LoaderCircle size={14} />{' '}
              {leavingArcade
                ? '正在进入游戏室 · 探索位置已保存'
                : loadingScene
                  ? `正在进入${getScene(loadingScene).title}`
                  : '正在进入机甲'}
            </output>
          )}
          {error && (
            <div className="world-error" role="alert">
              {error}
              <Button variant="outline" onClick={() => setPanel('directory')}>
                打开目录
              </Button>
            </div>
          )}
          {compact && showPad && !panel && !help && !menuOpen && (
            <div className="mobile-controls" aria-label="触控方向控制">
              <VirtualJoystick
                onChange={(v) => game.current?.setDirection(v)}
              />
              <button
                className="touch-interact"
                onClick={interact}
                disabled={!near}
                aria-label="与附近物件互动"
              >
                E
              </button>
            </div>
          )}
        </>
      )}
      {blueprint && (
        <WorldAtlas
          posts={posts}
          snapshot={snapshot}
          onClose={() => setBlueprint(false)}
          onAction={(action) => actionRef.current(action)}
        />
      )}
      {!panel && !blueprint && ready && !loadingScene && (
        <aside className="journey-status" aria-label="当前位置">
          <span className="journey-location">{scene.en}</span>
          <p>{scene.title}</p>
        </aside>
      )}
      <footer className="quiet-world-tools">
        <Popover open={help} onOpenChange={setHelp}>
          <PopoverTrigger
            render={
              <button aria-label="操作说明" className="world-tool-button" />
            }
          >
            <CircleHelp size={18} />
          </PopoverTrigger>
          <PopoverContent className="world-help" align="start">
            <p>点击通道移动，点击门或物件自动走近并互动。</p>
            <p className="keyboard-help">
              <kbd>WASD</kbd> / 方向键移动
              <br />
              <kbd>E</kbd> / <kbd>Enter</kbd> 与附近物件互动
              <br />
              <kbd>Shift</kbd> 快走
              <br />
              <kbd>M</kbd> 机甲拆解图
            </p>
            <p className="touch-help">
              打开下方摇杆可手动行走，可斜向移动，推得越远走得越快。点「拆解图」查看完整机甲并选择目的地。
            </p>
            <p>也可以从上方直接阅读内容。</p>
          </PopoverContent>
        </Popover>
        <button
          className="world-tool-button"
          aria-label="机甲拆解图"
          onClick={() => setBlueprint((v) => !v)}
        >
          <Layers3 size={18} />
          <span className="atlas-label">地图</span>
        </button>
        {compact && (
          <button
            className="world-tool-button pad-toggle"
            aria-label={showPad ? '收起方向控制' : '展开方向控制'}
            aria-pressed={showPad}
            onClick={() => {
              game.current?.setDirection({ x: 0, y: 0 });
              setShowPad((v) => !v);
            }}
          >
            <Gamepad2 size={19} />
          </button>
        )}
        {intro && !panel && (
          <span className="first-visit-hint">
            {compact
              ? '点通道行走 · 点物件探索 · 拆解图选目的地'
              : '点击栈道 / WASD 行走 · E 互动 · M 拆解图'}
          </span>
        )}
      </footer>
      <Sheet
        open={panel !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <SheetContent
          className={`directory-sheet ${panel === 'article' || panel === 'vault' ? 'reader-sheet' : panel === 'game' ? 'game-sheet' : ''}`}
          showCloseButton={false}
        >
          <div className="panel-heading">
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
                    onClick={() => openArticle(p.id)}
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
                <div className="reader-status" role="status">
                  <LoaderCircle />
                  正在展开这页记录
                </div>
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
                onArticle={openArticle}
              />
            </>
          )}
        </SheetContent>
      </Sheet>
    </main>
  );
}
