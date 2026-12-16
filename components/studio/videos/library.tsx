'use client';
/* oxlint-disable nextjs/no-html-link-for-pages -- Local files belong to this document. */
/* oxlint-disable nextjs/no-img-element -- Local video thumbnails are ephemeral data URLs. */
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  Film as FilmIcon,
  FolderOpen,
  ImagePlus,
  PencilLine,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { StudioShell } from '../studio-shell';
import { isVideo, timecode } from '@/lib/studio/films';
import { Projector } from './projector';
import './videos.css';

type Entry = {
  id: string;
  category: string;
  title: string;
  src: string;
  size: number;
  year?: string;
  poster?: string;
  description?: string;
  duration?: number;
  shape?: string;
  scanned?: boolean;
};
const genres = ['短片', 'MV', '旅行', '日常', '实验', '教程', '游戏', '未分类'];
function frame(player: HTMLVideoElement) {
  if (!player.videoWidth || player.readyState < 2) return;
  const image = document.createElement('canvas');
  const scale = Math.min(
    1,
    640 / Math.max(player.videoWidth, player.videoHeight),
  );
  image.width = player.videoWidth * scale;
  image.height = player.videoHeight * scale;
  const ctx = image.getContext('2d');
  if (!ctx) return;
  try {
    ctx.drawImage(player, 0, 0, image.width, image.height);
    return image.toDataURL('image/jpeg', 0.86);
  } catch {
    // Some codecs expose dimensions before they can supply a drawable frame.
    return;
  }
}
// Probe one clip at a time. Releasing the decoder here keeps a large folder
// from creating a video element (and decoder) for every row in the playlist.
function useThumbnails(
  list: readonly Entry[],
  setList: React.Dispatch<React.SetStateAction<readonly Entry[]>>,
) {
  const next = list.find((item) => !item.poster && !item.scanned);
  useEffect(() => {
    if (!next) return;
    const probe = document.createElement('video');
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'auto';
    let done = false;
    const release = () => {
      done = true;
      clearTimeout(timeout);
      probe.onloadeddata = null;
      probe.onseeked = null;
      probe.onerror = null;
      probe.removeAttribute('src');
      probe.load();
    };
    const finish = () => {
      if (done) return;
      const poster = frame(probe),
        duration = probe.duration;
      release();
      setList((previous) =>
        previous.map((row) =>
          row.id === next.id
            ? {
                ...row,
                scanned: true,
                poster: row.poster ?? poster,
                duration:
                  row.duration ??
                  (Number.isFinite(duration) ? duration : undefined),
              }
            : row,
        ),
      );
    };
    const timeout = setTimeout(finish, 4500);
    probe.onloadeddata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0.3) {
        probe.onseeked = finish;
        probe.currentTime = Math.min(0.7, probe.duration / 4);
      } else finish();
    };
    probe.onerror = finish;
    probe.src = next.src;
    return release;
  }, [next, setList]);
}

export function VideoLibrary() {
  const [list, setList] = useState<readonly Entry[]>([]);
  useThumbnails(list, setList);
  const [chosen, setChosen] = useState('');
  const [filter, setFilter] = useState('');
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const files = useRef<HTMLInputElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const counter = useRef(0);
  const owned = useRef(new Set<string>());
  const categories = [...new Set(list.map((item) => item.category))];
  const filtered =
    filter && categories.includes(filter)
      ? list.filter((item) => item.category === filter)
      : list;
  const selected = filtered.find((item) => item.id === chosen) ?? filtered[0];
  const selectedId = selected?.id;

  useEffect(() => {
    const video = player.current;
    if (!video || !selectedId) return;
    const readMetadata = () => {
      if (video.error) {
        setError(
          '浏览器无法播放这个视频。请检查文件，或换用 H.264 编码的 MP4。',
        );
        return;
      }
      if (video.readyState < 1) return;
      const shape =
        video.videoWidth && video.videoHeight
          ? video.videoWidth + ' × ' + video.videoHeight
          : undefined;
      const duration = Number.isFinite(video.duration)
        ? video.duration
        : undefined;
      setList((previous) => {
        const row = previous.find((item) => item.id === selectedId);
        if (
          !row ||
          (row.shape === shape &&
            (duration === undefined || row.duration === duration))
        )
          return previous;
        return previous.map((item) =>
          item.id === row.id
            ? { ...item, shape, duration: duration ?? row.duration }
            : item,
        );
      });
    };
    // A blob URL can already have metadata by the time the effect runs.
    video.addEventListener('loadedmetadata', readMetadata);
    video.addEventListener('durationchange', readMetadata);
    video.addEventListener('resize', readMetadata);
    video.addEventListener('error', readMetadata);
    const frameId = requestAnimationFrame(readMetadata);
    return () => {
      cancelAnimationFrame(frameId);
      video.removeEventListener('loadedmetadata', readMetadata);
      video.removeEventListener('durationchange', readMetadata);
      video.removeEventListener('resize', readMetadata);
      video.removeEventListener('error', readMetadata);
    };
  }, [selectedId]);

  useEffect(() => {
    const urls = owned.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);
  function retry() {
    setError('');
    player.current?.load();
  }
  function select(item?: Entry) {
    if (error && item?.id === selected?.id) retry();
    setChosen(item?.id ?? '');
    setError('');
    setNote('');
    setEditing(false);
  }
  function view(item: Entry) {
    select(item);
    // The playlist follows the player on narrow screens.
    if (matchMedia('(max-width: 940px)').matches) {
      requestAnimationFrame(() => {
        const rect = screen.current?.getBoundingClientRect();
        if (rect && (rect.top < 0 || rect.bottom > innerHeight))
          screen.current?.scrollIntoView({
            block: 'start',
            behavior: 'instant',
          });
      });
    }
  }
  function add(incoming: FileList) {
    const items = Array.from(incoming)
      .filter(isVideo)
      .map((file) => {
        const src = URL.createObjectURL(file);
        owned.current.add(src);
        return {
          id: 'local-' + ++counter.current,
          title: file.name.replace(/\.[^.]*$/, '') || file.name,
          category: '未分类',
          src,
          size: file.size,
        };
      });
    if (items.length) {
      setList((previous) => [...previous, ...items]);
      setFilter('');
      select(items[0]);
    }
    setNote(
      items.length < incoming.length
        ? '已跳过非视频文件。请选择 MP4、WebM 或浏览器支持的其他视频。'
        : '',
    );
  }
  function update(item: Entry, details: Partial<Entry>) {
    setList((previous) =>
      previous.map((row) =>
        row.id === item.id ? { ...row, ...details } : row,
      ),
    );
  }
  function remove(item: Entry) {
    const remaining = list.filter((row) => row !== item);
    setList(remaining);
    if (selected === item) {
      setFilter('');
      select(remaining[0]);
    }
    if (owned.current.delete(item.src)) URL.revokeObjectURL(item.src);
  }
  const open = () => files.current?.click();
  const addButton = (
    <button className="st-btn" onClick={open}>
      <Plus size={17} />
      添加本机视频
    </button>
  );
  return (
    <StudioShell
      room="videos"
      title="本机预览"
      tools={
        <div className="st-actions">
          <a href="/videos" className="st-link">
            <ArrowLeft size={16} /> 返回影像
          </a>
          {selected && addButton}
        </div>
      }
    >
      <input
        ref={files}
        type="file"
        multiple
        hidden
        accept="video/*,.mkv,.mov,.m4v,.webm,.mp4"
        aria-label="选择本机视频"
        onChange={(e) => {
          if (e.target.files) add(e.target.files);
          e.target.value = '';
        }}
      />
      <div
        className="film-room"
        data-over={drag || undefined}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setDrag(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDrag(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
      >
        {!selected ? (
          <section className="film-screen">
            <div className="film-copy">
              <span className="film-count">
                <i /> 仅此设备
              </span>
              <h2>试映室</h2>
              <p>
                带上自己的片子，试试放映效果。
                <br />
                选封面、改片名、整理片单。
              </p>
              <button className="st-btn" onClick={open}>
                <FolderOpen size={18} />
                选本机视频
              </button>
              <small>支持多选，也可以直接拖到这里</small>
            </div>
            <Projector />
            <span className="film-gate" aria-hidden="true" />
          </section>
        ) : (
          <div className="film-layout">
            <section className="film-playing" aria-label="放映区">
              <div className="film-view" ref={screen}>
                {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- The user may not have a separate subtitle file. */}
                <video
                  key={selected.id}
                  ref={player}
                  playsInline
                  controls
                  preload="metadata"
                  aria-label={selected.title}
                  data-portrait={
                    (selected.shape &&
                      Number(selected.shape.split(' × ')[0]) <
                        Number(selected.shape.split(' × ')[1])) ||
                    undefined
                  }
                  poster={selected.poster}
                  src={selected.src}
                  hidden={!!error}
                />
                {error && (
                  <div className="film-error" role="alert">
                    <FilmIcon />
                    <p>{error}</p>
                    <div className="st-actions">
                      <button className="st-btn" onClick={retry}>
                        重试
                      </button>
                      <button className="st-btn" onClick={open}>
                        选择其他视频
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="film-details st-row">
                <div>
                  <div className="st-tone">
                    {[
                      '本机预览',
                      selected.category,
                      selected.year,
                      selected.shape,
                      timecode(selected.duration),
                      selected.size
                        ? (selected.size / 1048576).toFixed(1) + ' MB'
                        : null,
                    ]
                      .filter(Boolean)
                      .join('  ·  ')}
                  </div>
                  <h2>{selected.title}</h2>
                </div>
                <div className="st-actions">
                  <button
                    className="st-btn"
                    onClick={() => setEditing(!editing)}
                    aria-expanded={editing}
                  >
                    <PencilLine size={15} />
                    {editing ? '收起' : '编辑信息'}
                  </button>
                  <button
                    className="st-btn square"
                    aria-label="用当前画面作封面"
                    title="用当前画面作封面"
                    disabled={!!error}
                    onClick={() => {
                      const poster = player.current && frame(player.current);
                      if (poster) {
                        update(selected, { poster });
                        setNote('已用当前画面作为片单封面。');
                      } else setNote('请先播放到想截取的画面。');
                    }}
                  >
                    <ImagePlus size={17} />
                  </button>
                  <button
                    className="st-btn plain square"
                    aria-label="从片单移除"
                    title="从片单移除"
                    onClick={() => remove(selected)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {!editing && selected.description && (
                <p className="film-intro">{selected.description}</p>
              )}
              {editing && (
                <form
                  key={selected.id}
                  className="film-editor"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    const read = (name: string) => {
                      const value = data.get(name);
                      return typeof value === 'string' ? value.trim() : '';
                    };
                    update(selected, {
                      title: read('title') || selected.title,
                      category: read('category') || '未分类',
                      year: read('year'),
                      description: read('description'),
                    });
                    setEditing(false);
                    setFilter('');
                    setNote('已更新本次预览的片单。');
                  }}
                >
                  <label>
                    片名
                    <input
                      className="st-input"
                      name="title"
                      required
                      maxLength={140}
                      defaultValue={selected.title}
                    />
                  </label>
                  <label>
                    类型
                    <input
                      className="st-input"
                      name="category"
                      list="film-categories"
                      placeholder="可自定义"
                      maxLength={20}
                      defaultValue={
                        selected.category === '未分类' ? '' : selected.category
                      }
                    />
                  </label>
                  <datalist id="film-categories">
                    {[...new Set([...genres, ...categories])].map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </datalist>
                  <label>
                    年份
                    <input
                      className="st-input"
                      name="year"
                      inputMode="numeric"
                      pattern="[0-9]{4}"
                      maxLength={4}
                      defaultValue={selected.year}
                    />
                  </label>
                  <label>
                    简介
                    <textarea
                      className="st-input"
                      name="description"
                      maxLength={1000}
                      defaultValue={selected.description}
                    />
                  </label>
                  <div className="st-actions">
                    <button className="st-btn primary" type="submit">
                      保存预览
                    </button>
                    <button
                      className="st-btn plain"
                      type="button"
                      onClick={() => setEditing(false)}
                    >
                      <X size={15} />
                      取消
                    </button>
                  </div>
                </form>
              )}
            </section>
            <aside className="film-index" aria-label="片单">
              <div className="st-row">
                <h3>
                  片单 <span>{filtered.length}</span>
                </h3>
                {categories.length > 1 && (
                  <select
                    aria-label="按影片类型筛选"
                    value={filter}
                    onChange={(e) => {
                      const category = e.target.value;
                      setFilter(category);
                      if (category && selected.category !== category) {
                        const first = list.find(
                          (item) => item.category === category,
                        );
                        if (first) view(first);
                      }
                    }}
                  >
                    <option value="">全部类型</option>
                    {categories.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="film-list">
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    aria-current={item === selected ? 'true' : undefined}
                    onClick={() => view(item)}
                  >
                    <span className="film-thumb">
                      {item.poster ? (
                        <img src={item.poster} alt="" />
                      ) : (
                        <FilmIcon size={20} />
                      )}
                      {item === selected && (
                        <i>
                          <Play size={13} fill="currentColor" />
                        </i>
                      )}
                    </span>
                    <span>
                      <strong>{item.title}</strong>
                      <small>
                        {[item.category, timecode(item.duration)]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </aside>
          </div>
        )}
        {drag && (
          <div className="film-drop">
            <ArrowDownToLine size={28} />
            松开加入片单
          </div>
        )}
      </div>
      <p className="film-note" aria-live="polite">
        {note ||
          '本机选取的视频仅在当前页面播放，不会上传。刷新后清空本机片单。'}
      </p>
    </StudioShell>
  );
}
