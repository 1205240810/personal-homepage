'use client';
import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { ArrowRight, Play, RotateCcw, X } from 'lucide-react';
import {
  chapterAt,
  timecode,
  startingQuality,
  type Film,
  type NetworkHint,
  type Quality,
} from '@/lib/studio/films';

export type Projection = { play: (at: number) => void };

function Soundtrack({
  film,
  time,
  onSeek,
}: {
  film: Film;
  time: number;
  onSeek: (at: number) => void;
}) {
  const progress = Math.min(100, Math.max(0, (time / film.duration) * 100));
  const path = film.waveform
    .map((level, i) => {
      const h = Math.max(3, level);
      return 'M' + (i * 4 + 2) + ' ' + (50 - h / 2) + 'v' + h;
    })
    .join('');
  const clock = timecode(time) || '00:00';
  return (
    <div className="cinema-timeline">
      <span>{clock}</span>
      <div className="cinema-wave">
        <svg
          aria-hidden="true"
          viewBox={'0 0 ' + film.waveform.length * 4 + ' 100'}
          preserveAspectRatio="none"
          strokeWidth="2.6"
        >
          <path d={path} stroke="#71818d" />
          <path
            d={path}
            stroke="currentColor"
            style={{ clipPath: 'inset(0 ' + (100 - progress) + '% 0 0)' }}
          />
        </svg>
        <i style={{ left: progress + '%' }} />
        <input
          type="range"
          min="0"
          max={film.duration}
          step="0.1"
          value={Math.min(film.duration, time)}
          aria-label="按声波定位"
          aria-valuetext={clock + ' / ' + timecode(film.duration)}
          onChange={(event) => onSeek(event.currentTarget.valueAsNumber)}
        />
      </div>
      <span>{timecode(film.duration)}</span>
    </div>
  );
}

export function Theatre({
  film,
  ref,
  onNext,
}: {
  film: Film;
  ref: Ref<Projection>;
  onNext?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [quality, setQuality] = useState<Quality>('HD');
  const [note, setNote] = useState('');
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  // Some mobile browsers cannot seek before metadata arrives. Remember the
  // requested offset and restore it on loadedmetadata, including on retry.
  const pending = useRef<number | null>(null);
  const generation = useRef(0);
  const scene = chapterAt(film, time);

  function resume(v: HTMLVideoElement) {
    const token = ++generation.current;
    void v.play().catch((e: unknown) => {
      if (generation.current !== token || v.error || !v.paused) return;
      if (e instanceof DOMException && e.name === 'AbortError') return;
      setNote('请点画面中的播放键继续。');
    });
  }
  function load(
    v: HTMLVideoElement,
    mode: Quality,
    at: number,
    autoplay: boolean,
  ) {
    generation.current++;
    setFailed(false);
    setNote('');
    setEnded(false);
    setTime(at);
    setQuality(mode);
    pending.current = at;
    const rate = v.playbackRate;
    v.src =
      (mode === 'ECO'
        ? film.economySrc
        : mode === 'SD'
          ? film.lowSrc
          : film.src) ?? film.src;
    v.defaultPlaybackRate = rate;
    v.playbackRate = rate;
    if (autoplay) resume(v);
  }

  useImperativeHandle(ref, () => ({
    play(at) {
      const v = player.current;
      if (!v || !dialog.current) return;
      const connection = (navigator as Navigator & { connection?: NetworkHint })
        .connection;
      const mode = startingQuality(
        film,
        matchMedia('(max-width: 640px)').matches,
        connection,
      );
      dialog.current.showModal();
      v.poster = film.art;
      // Invoke play in the original tap handler so iOS can start with sound.
      load(v, mode, at, true);
    },
  }));

  function seek(at: number, play = false) {
    const v = player.current;
    if (!v) return;
    setEnded(false);
    setTime(at);
    if (v.error) return load(v, quality, at, play);
    if (v.readyState < 1) pending.current = at;
    else v.currentTime = at;
    if (play) resume(v);
  }

  function release() {
    const v = player.current;
    generation.current++;
    pending.current = null;
    if (!v) return;
    v.pause();
    v.removeAttribute('poster');
    v.removeAttribute('src');
    v.load();
  }
  function dismiss() {
    dialog.current?.close();
    player.current?.pause();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cinema-name"
      className="cinema-player"
      closedby="any"
      onClose={() => {
        if (!dialog.current?.open) release();
      }}
    >
      <div className="cinema-frame">
        <header>
          <h3 id="cinema-name">{film.title}</h3>
          {(film.lowSrc || film.economySrc) && (
            <select
              aria-label="画质"
              value={quality}
              onChange={(event) => {
                const v = player.current;
                if (v)
                  load(
                    v,
                    event.target.value as Quality,
                    pending.current ?? (v.error ? time : v.currentTime),
                    !v.paused || failed,
                  );
              }}
            >
              <option value="HD">
                高清 1080p{film.fps === 60 ? '60' : ''}
              </option>
              {film.lowSrc && <option value="SD">流畅 720p</option>}
              {film.economySrc && <option value="ECO">省流 480p</option>}
            </select>
          )}
          <button aria-label="关闭放映" onClick={dismiss}>
            <X size={20} />
          </button>
        </header>
        <div className="cinema-picture">
          {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- Optional WebVTT for spoken material. The MV has in-frame lyrics. */}
          <video
            aria-label={film.title}
            ref={player}
            playsInline
            controls
            preload="auto"
            onLoadedMetadata={(event) => {
              const v = event.currentTarget;
              if (pending.current !== null) {
                if (pending.current > 0)
                  v.currentTime = Math.min(v.duration, pending.current);
                pending.current = null;
              }
            }}
            onPlaying={() => {
              setNote('');
              setEnded(false);
            }}
            onEnded={() => setEnded(true)}
            onTimeUpdate={(event) => {
              if (
                pending.current === null &&
                dialog.current?.open &&
                !event.currentTarget.error
              )
                setTime(event.currentTarget.currentTime);
            }}
            onError={(event) => {
              if (
                dialog.current?.open &&
                event.currentTarget.hasAttribute('src')
              )
                setFailed(true);
            }}
          >
            {film.captions && (
              <track
                default
                kind="captions"
                src={film.captions}
                srcLang="zh"
                label="中文"
              />
            )}
          </video>
          {failed ? (
            <div className="cinema-finish" role="alert">
              <p>影片没有载入，请检查网络或切换画质。</p>
              <button
                onClick={() => {
                  if (player.current) load(player.current, quality, time, true);
                }}
              >
                <RotateCcw size={16} />
                重试
              </button>
            </div>
          ) : ended ? (
            <div className="cinema-finish">
              <button onClick={() => seek(0, true)}>
                <RotateCcw size={16} />
                重播
              </button>
              {onNext && (
                <button
                  onClick={() => {
                    dismiss();
                    onNext();
                  }}
                >
                  看看下一部 <ArrowRight size={16} />
                </button>
              )}
            </div>
          ) : null}
        </div>
        {note && !failed && <output className="cinema-hint">{note}</output>}
        <Soundtrack film={film} time={time} onSeek={(at) => seek(at)} />
        <div className="cinema-cues">
          {film.chapters.map((s) => (
            <button
              key={s.at}
              aria-current={s === scene ? 'true' : undefined}
              onClick={() => seek(s.at, true)}
            >
              <Play size={12} fill="currentColor" />
              {s.title} <small>{timecode(s.at) || '00:00'}</small>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
