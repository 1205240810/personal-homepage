/* oxlint-disable nextjs/no-html-link-for-pages -- Leave the Phaser document when opening a full article. */
/* oxlint-disable nextjs/no-img-element -- The map uses the same pre-encoded WebP as the exploration canvas. */
import { useLayoutEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  FolderOpen,
  Gamepad2,
  MapPin,
  Footprints,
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
const roomNumber = (index: number) => String(index + 1);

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
          <strong>{atHub ? '云上庭院' : scene.title}</strong>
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
                alt="云上庭院全景，编号对应可直达的地点"
              />
              {DISTRICTS.map((d, i) => {
                const here = scene.id === d.sceneId;
                return (
                  <button
                    key={d.id}
                    className="wa-marker"
                    data-below={
                      !!player &&
                      player.y < d.position.y &&
                      Math.abs(player.x - d.position.x) < 10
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
                {player ? '你的位置' : '点编号直接前往'}
              </span>
              <button onClick={() => go(hub.id)}>
                <ArrowLeft size={16} aria-hidden />
                {atHub ? '继续探索' : '回庭院'}
              </button>
            </figcaption>
          </figure>
          <nav className="wa-rooms" aria-label="直达地点">
            <h3>直达地点</h3>
            {DISTRICTS.map((d, i) => {
              const here = scene.id === d.sceneId;
              return (
                <button
                  key={d.id}
                  onClick={() => go(d.sceneId)}
                  aria-current={here ? 'location' : undefined}
                >
                  <img
                    src={getScene(d.sceneId).art.replace(
                      /\.webp$/,
                      '-thumb.webp',
                    )}
                    width={100}
                    height={64}
                    alt=""
                  />
                  <span>
                    <strong>
                      <b aria-hidden>{roomNumber(i)}</b>
                      {d.title}
                    </strong>
                    {here && <em>当前</em>}
                    <small>
                      {d.id === 'blog'
                        ? `${posts.length} 篇文章与笔记`
                        : d.id === 'projects'
                          ? `${projects.length} 个公开项目与在线演示`
                          : d.subtitle}
                    </small>
                  </span>
                  <ArrowRight size={19} aria-hidden />
                </button>
              );
            })}
            <button
              className="wa-arcade"
              onClick={onWalkToArcade ?? (() => go('graduate'))}
            >
              <Footprints size={18} aria-hidden />
              <span>
                <strong>
                  {onWalkToArcade ? '走到街机' : '去试作间找街机'}
                </strong>
                <small>在试作间停下</small>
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
              </button>
            );
          })}
          <button onClick={() => onAction({ type: 'open-arcade' })}>
            <Gamepad2 size={19} aria-hidden />
            游戏室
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
              '留意各处不起眼的小物件，找到的故事会收在这里。'}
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
