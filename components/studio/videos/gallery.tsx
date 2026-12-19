'use client';
/* oxlint-disable nextjs/no-img-element -- Pre-encoded stills and an in-memory ticket. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Enter local preview in its own document. */
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  ChevronDown,
  Film as FilmIcon,
  FolderOpen,
  Link2,
  Play,
  Ticket,
  X,
} from 'lucide-react';
import {
  filmById,
  films,
  screenings,
  timecode,
  type Film,
} from '@/lib/studio/films';
import { StudioShell } from '../studio-shell';
import { Theatre, type Projection } from './theatre';
import { makeTicket } from './ticket';
import './gallery.css';

const categories = [...new Set(films.map((item) => item.category))];
const numberOf = (film: Film) =>
  String(films.indexOf(film) + 1).padStart(2, '0');

function TicketStub({ film }: { film: Film }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [png, setPng] = useState('');
  const [failure, setFailure] = useState(false);
  async function open() {
    dialog.current?.showModal();
    if (png) return;
    setFailure(false);
    try {
      setPng(await makeTicket(film, numberOf(film)));
    } catch {
      setFailure(true);
    }
  }
  return (
    <>
      <button onClick={() => void open()}>
        <Ticket size={17} />
        留张票根
      </button>
      <dialog
        ref={dialog}
        className="cinema-ticket"
        aria-label={film.title + '的票根'}
        closedby="any"
      >
        <div>
          <div className="cinema-ticket-top">
            <span>放映票根</span>
            <button
              aria-label="关闭票根"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
          </div>
          {png ? (
            <>
              <img
                width="1080"
                height="1240"
                src={png}
                alt={film.title + '的纪念票根'}
              />
              <a
                href={png}
                download={film.title + '-放映票根.png'}
                className="st-btn primary"
              >
                <ArrowDownToLine size={17} />
                保存票根
              </a>
            </>
          ) : (
            <output>
              {failure ? '票根生成失败，请关闭后重试。' : '正在印制…'}
            </output>
          )}
        </div>
      </dialog>
    </>
  );
}

export function FilmGallery({ initial }: { initial?: string }) {
  const [film, setFilm] = useState(() => filmById(initial));
  const [filter, setFilter] = useState('');
  const [copied, setCopied] = useState('');
  const theatre = useRef<Projection>(null);
  const showcase = useRef<HTMLElement>(null);
  const items = screenings.filter(
    (work) => !filter || filter === work.category,
  );
  const next = items[(items.indexOf(film) + 1) % items.length];
  const play = (at = 0) => theatre.current?.play(at);

  useEffect(() => {
    function restore() {
      setFilm(
        filmById(new URL(location.href).searchParams.get('film') ?? undefined),
      );
      setFilter('');
      setCopied('');
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(''), copied === 'ok' ? 2200 : 15000);
    return () => clearTimeout(id);
  }, [copied]);

  function select(work: Film) {
    setFilm(work);
    setCopied('');
    const url = new URL(location.href);
    url.searchParams.set('film', work.id);
    history.replaceState(history.state, '', url);
    document.title = work.title + ' · 影像';
    if ((showcase.current?.getBoundingClientRect().top ?? 0) < -60) {
      showcase.current?.scrollIntoView({ block: 'start' });
    }
  }

  async function share() {
    const url = new URL('/videos', location.origin);
    url.searchParams.set('film', film.id);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied('ok');
    } catch {
      setCopied(url.href);
    }
  }

  return (
    <StudioShell
      room="videos"
      title="影像"
      tools={
        <a className="st-link" href="/videos?preview=local">
          <FolderOpen size={17} />
          本机预览
        </a>
      }
    >
      <section
        className="cinema-feature"
        ref={showcase}
        aria-labelledby="feature-title"
        data-film={film.id}
      >
        <button
          className="cinema-art"
          aria-label={'播放' + film.title}
          onClick={() => play()}
          tabIndex={-1}
        >
          <img
            key={film.id}
            src={film.art}
            width="1920"
            height="1080"
            fetchPriority="high"
            alt=""
          />
        </button>
        <div className="cinema-copy" aria-live="polite" aria-atomic="true">
          <div className="cinema-credit">
            <span>Nº {numberOf(film)}</span>
            <i />
            {film.category}
            <i />
            {timecode(film.duration)}
          </div>
          <h2 id="feature-title">
            {film.title.split(' · ')[0]}
            {film.title.includes(' · ') && (
              <small>{film.title.split(' · ').slice(1).join(' · ')}</small>
            )}
          </h2>
          <p>{film.description}</p>
          {film.credits && (
            <span className="cinema-creditline">{film.credits}</span>
          )}
          <div className="cinema-actions">
            <button className="cinema-play" onClick={() => play()}>
              <Play size={16} fill="currentColor" />
              放映正片
            </button>
            <TicketStub key={film.id} film={film} />
            <button
              onClick={() => void share()}
              title="复制作品链接"
              aria-label="复制作品链接"
              className="cinema-share"
            >
              {copied === 'ok' ? <Check size={18} /> : <Link2 size={18} />}
            </button>
          </div>
          {copied && (
            <output className="cinema-copied">
              {copied === 'ok' ? '已复制作品链接' : copied}
            </output>
          )}
        </div>
      </section>
      <section aria-label="作品片单" className="cinema-lineup">
        <div className="cinema-filter">
          <FilmIcon size={16} />
          <span>
            {filter || '全部'}
            <small>{String(items.length).padStart(2, '0')}</small>
          </span>
          <ChevronDown size={14} />
          <select
            value={filter}
            aria-label="按影片类型筛选"
            onChange={(e) => {
              const genre = e.target.value;
              setFilter(genre);
              const first = screenings.find((work) => work.category === genre);
              if (first && film.category !== genre) select(first);
            }}
          >
            <option value="">全部类型</option>
            {categories.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <div className="cinema-works">
          {items.map((work) => (
            <button
              key={work.id}
              aria-current={film === work ? 'true' : undefined}
              onClick={() => select(work)}
            >
              <img
                src={work.thumbnail}
                alt=""
                width={144}
                height={81}
                loading="lazy"
              />
              <span>
                <strong>{work.title}</strong>
                <small>
                  {work.category}　/　{timecode(work.duration)}
                </small>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
      <section className="cinema-chapters" aria-labelledby="cut-title">
        <header>
          <h3 id="cut-title">镜头索引</h3>
          <span>从画面开始放映</span>
        </header>
        <div data-count={film.chapters.length}>
          {film.chapters.map((scene) => (
            <button key={scene.image} onClick={() => play(scene.at)}>
              <span>
                <img
                  src={scene.image}
                  alt=""
                  width={896}
                  height={504}
                  loading="lazy"
                />
                <i>
                  <Play size={16} fill="currentColor" />
                </i>
              </span>
              <strong>{scene.title}</strong>
              <small>{timecode(scene.at) || '00:00'}</small>
            </button>
          ))}
        </div>
      </section>
      <Theatre
        key={film.id}
        film={film}
        ref={theatre}
        onNext={items.length > 1 ? () => select(next) : undefined}
      />
    </StudioShell>
  );
}
