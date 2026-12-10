/* oxlint-disable nextjs/no-html-link-for-pages -- Leave the Phaser document when opening a full article. */
/* oxlint-disable nextjs/no-img-element -- The map uses the same pre-encoded WebP as the exploration canvas. */
import { useLayoutEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  FolderOpen,
  Gamepad2,
  MapPin,
  Notebook,
  UserRound,
  X,
} from 'lucide-react';
import { DISTRICTS, getScene } from '@/lib/world/registry';
import type { ArticleSummary } from '@/lib/content/source';
import type { WorldAction, WorldSnapshot } from '@/lib/world/types';
import projects from '@/content/data/projects.json';
import { DISCOVERIES } from '@/lib/world/discoveries';
import './atlas.css';

const hub = getScene('hub');
const roomNumber = (index: number) => String(index + 1).padStart(2, '0');

export function WorldAtlas({
  posts,
  snapshot,
  onClose,
  onAction,
  onWalkToArcade,
}: {
  posts: ArticleSummary[];
  snapshot: WorldSnapshot | null;
  onClose: () => void;
  onAction: (action: WorldAction) => void;
  onWalkToArcade?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Close while the dialog is still mounted so the browser restores focus.
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  const scene = getScene(snapshot?.sceneId ?? hub.id);
  const atHub = scene.id === hub.id;
  const player =
    atHub && snapshot
      ? {
          x: (snapshot.position.x / hub.width) * 100,
          y: (snapshot.position.y / hub.height) * 100,
        }
      : null;
  const found = DISCOVERIES.filter((d) => snapshot?.discoveries.includes(d.id));
  const go = (sceneId: string) => {
    if (sceneId === scene.id) {
      onClose();
      return;
    }
    onAction({
      type: 'enter-scene',
      sceneId,
      spawnId:
        scene.returnTo?.sceneId === sceneId
          ? scene.returnTo.spawnId
          : undefined,
    });
  };

  return (
    <dialog
      ref={dialog}
      className="world-atlas"
      aria-labelledby="world-atlas-title"
      aria-describedby="world-atlas-location"
      closedby="any"
      onCancel={onClose}
    >
      <header className="wa-header">
        <h2 id="world-atlas-title">探索地图</h2>
        <p id="world-atlas-location">
          <MapPin size={16} aria-hidden />
          当前位置
          <strong>{atHub ? '环行栈道' : scene.title}</strong>
        </p>
        <button
          className="wa-close"
          onClick={onClose}
          aria-label="关闭地图，继续探索"
        >
          <X size={23} aria-hidden />
        </button>
      </header>
      <div className="wa-body">
        <div className="wa-guide">
          <figure>
            <div className="wa-map">
              <img
                src={hub.art}
                width={hub.width}
                height={hub.height}
                alt="环行栈道与三座舱门的俯视图"
              />
              {DISTRICTS.map((d, i) => {
                const here = scene.id === d.sceneId;
                return (
                  <button
                    key={d.id}
                    className="wa-marker"
                    // Keep the player's exact position visible on the east walkway.
                    data-left={
                      player &&
                      player.x > d.position.x + 4 &&
                      Math.abs(player.y - d.position.y) < 18
                        ? ''
                        : undefined
                    }
                    style={{
                      left: `${d.position.x}%`,
                      top: `${d.position.y}%`,
                    }}
                    onClick={() => go(d.sceneId)}
                    aria-label={here ? `继续探索${d.title}` : `进入${d.title}`}
                    aria-current={here ? 'location' : undefined}
                  >
                    <b>{roomNumber(i)}</b>
                    <span>{d.title}</span>
                  </button>
                );
              })}
              {player && (
                <span
                  className="wa-you"
                  aria-hidden
                  style={{
                    left: `${player.x}%`,
                    top: `${player.y}%`,
                  }}
                />
              )}
            </div>
            <figcaption>
              <span className={player ? 'wa-key' : undefined}>
                {player ? '你在这里' : '点选编号进入舱室'}
              </span>
              <button onClick={() => go(hub.id)}>
                <ArrowLeft size={16} aria-hidden />
                {atHub ? '继续探索栈道' : '回到栈道'}
              </button>
            </figcaption>
          </figure>
          <nav className="wa-rooms" aria-label="前往舱室">
            <h3>前往舱室</h3>
            {DISTRICTS.map((d, i) => {
              const here = scene.id === d.sceneId;
              return (
                <button
                  key={d.id}
                  onClick={() => go(d.sceneId)}
                  aria-current={here ? 'location' : undefined}
                >
                  <b>{roomNumber(i)}</b>
                  <span>
                    <strong>{d.title}</strong>
                    {here && <em>所在舱室</em>}
                    <small>
                      {d.id === 'blog' ? (
                        <>
                          {posts.length} 篇文章
                          {posts[0] && (
                            <>
                              {' '}
                              ·{' '}
                              <time dateTime={posts[0].date.slice(0, 10)}>
                                最近 {posts[0].date.slice(0, 10)}
                              </time>
                            </>
                          )}
                        </>
                      ) : d.id === 'projects' ? (
                        `${projects.length} 个公开项目与在线演示`
                      ) : (
                        d.subtitle
                      )}
                    </small>
                  </span>
                  <ArrowRight size={19} aria-hidden />
                </button>
              );
            })}
            <button onClick={onWalkToArcade ?? (() => go('graduate'))}>
              <Gamepad2 size={22} aria-hidden />
              <span>
                <strong>
                  {onWalkToArcade ? '走到街机' : '去试作间找街机'}
                </strong>
                <small>试作间里的街机角</small>
              </span>
              <ArrowRight size={19} aria-hidden />
            </button>
          </nav>
        </div>
        <nav className="wa-direct" aria-label="直接打开内容">
          <h3>直接打开</h3>
          {DISTRICTS.map((d) => {
            const [Icon, text] =
              d.id === 'blog'
                ? ([BookOpen, '阅读文章'] as const)
                : d.id === 'projects'
                  ? ([FolderOpen, '查看作品'] as const)
                  : ([UserRound, '个人档案'] as const);
            return (
              <button key={d.id} onClick={() => onAction(d.action)}>
                <Icon size={18} aria-hidden />
                {text}
                <ArrowUpRight size={16} aria-hidden />
              </button>
            );
          })}
          <button onClick={() => onAction({ type: 'open-arcade' })}>
            <Gamepad2 size={19} aria-hidden />
            游戏室
            <ArrowUpRight size={16} aria-hidden />
          </button>
        </nav>
        <details className="wa-notes">
          <summary>
            <Notebook size={18} aria-hidden />
            旅途拾遗
            <span>
              {found.length} / {DISCOVERIES.length}
            </span>
            <ChevronDown size={16} aria-hidden />
          </summary>
          <p>
            {found.length === 0 &&
              '留意舱室里不起眼的小物件，找到的故事会收在这里。'}
            探索进度保存在本机。
          </p>
          {found.map((d) => (
            <section key={d.id}>
              <h4>{d.title}</h4>
              <p>{d.text}</p>
              {d.id === 'paper-crane' && (
                <a href="/posts/cnblogs-13693028">翻到最早的那一页 ↗</a>
              )}
            </section>
          ))}
        </details>
      </div>
    </dialog>
  );
}
