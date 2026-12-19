'use client';
/* oxlint-disable nextjs/no-img-element -- Character posters are generated from the same vector scene as each canvas. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Leaving the stage ends the local audio session. */
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { ArrowUpRight, Check, Copy, Home, Play, Square } from 'lucide-react';
import { JamAudio, prepareSound } from '../../lib/band/audio';
import { Players, prepareArt } from '../../lib/band/players';
import {
  artNames,
  cleanRiff,
  colors,
  displayRiff,
  instruments,
  keys,
  root,
  secret,
  shareLink,
  words,
} from '../../lib/band/notes';
import './stage.css';
type Press = number | 'all' | 'sing' | 'stop';
type Motion = {
  order: string;
  enabled: boolean[];
  hint: string;
  loading: boolean;
  secret: boolean;
  invited: boolean;
};
const empty = (): Motion => ({
  order: '',
  enabled: Array(4).fill(false),
  hint: '我会跟唱最后四个键，再倒过来唱一遍。',
  loading: false,
  secret: false,
  invited: false,
});
function Player({ index, inline }: { index: number; inline: boolean }) {
  return (
    <span className="kb-sprite" data-player={index} aria-hidden="true">
      <img
        src={root + artNames[index] + '.webp'}
        alt=""
        width={570}
        height={456}
        decoding="async"
        loading={inline ? 'lazy' : 'eager'}
      />
      <canvas width="500" height="400" />
    </span>
  );
}
// Streamed HTML can arrive before React has attached the controls.
const subscribe = () => () => {};
export function KeyboardBand({ inline = false }: { inline?: boolean }) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const board = useRef<HTMLElement>(null);
  const action = useRef<(p: Press) => void>(() => {});
  const [view, setView] = useState<Motion>(empty);
  const [copied, setCopied] = useState('');
  const [fallback, setFallback] = useState('');
  const timeout = useRef<number>(0);
  useEffect(() => {
    const el = board.current;
    if (!el) return;
    let alive = true,
      generation = 0,
      anim = 0,
      drawing: Players | undefined,
      engine: JamAudio | undefined;
    let mode = empty(),
      history = '',
      singing = false,
      frame = -1,
      lit = -1,
      response = '',
      busy = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = (patch: Partial<Motion>) => {
      mode = { ...mode, ...patch };
      if (alive) setView(mode);
    };
    const shared = inline
      ? ''
      : cleanRiff(new URL(window.location.href).searchParams.get('riff'));
    if (shared) {
      history = shared;
      change({
        order: shared,
        invited: true,
        secret: shared === secret,
        hint: '收到一段旋律。点接唱，听听朋友敲了什么。',
      });
    }
    const art = Array.from(el.querySelectorAll<HTMLElement>('[data-player]'));
    const pips = Array.from(el.querySelectorAll<HTMLElement>('.kb-pips i'));
    const direction = el.querySelector<HTMLElement>('.kb-direction')!;
    function move(index: number, t: number, active: boolean) {
      if (!drawing || !active || reduced.matches) {
        art[index]?.classList.remove('kb-moving');
        return;
      }
      drawing.frame(index, t);
      art[index].classList.add('kb-moving');
    }
    function redraw() {
      anim = 0;
      if (!engine || !alive) return;
      const state = engine.live();
      const playing = mode.enabled.some(Boolean);
      const step = playing ? Math.floor(state.elapsed * 8) % 16 : -1;
      if (step !== frame) {
        pips[frame]?.classList.remove('kb-beat');
        pips[step]?.classList.add('kb-beat');
        frame = step;
      }
      mode.enabled.forEach((on, i) => move(i, state.elapsed, on));
      move(4, state.mouth, state.singing && !mode.secret);
      move(5, state.peel, state.singing && mode.secret);
      const message = state.singing
        ? state.reverse
          ? '← 回唱'
          : '跟唱 →'
        : '';
      if (message !== response) {
        direction.textContent = message;
        response = message;
      }
      if (lit !== state.slot) {
        lit = state.slot;
        el!
          .querySelectorAll('.kb-seq b')
          .forEach((slot, i) => slot.classList.toggle('kb-lit', lit === i));
      }
      if (singing && !state.singing) {
        singing = false;
        change({
          hint: mode.secret
            ? '隐藏乐手登场！下一句交给你。'
            : '换个顺序试试，或者把这段旋律分享出去。',
        });
      }
      if (playing || state.singing) anim = requestAnimationFrame(redraw);
    }
    function update() {
      if (!anim) anim = requestAnimationFrame(redraw);
    }
    let drawingReady: Promise<void> | undefined;
    function preload() {
      void prepareSound().catch(() => {});
      drawingReady ??= prepareArt()
        .then((data) => {
          if (!alive) return;
          drawing = new Players(
            data,
            art.map((n) => n.querySelector('canvas')!),
          );
        })
        .catch(() => {
          drawingReady = undefined;
        });
    }
    const observer =
      inline && 'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              if (entries[0]?.isIntersecting) {
                preload();
                observer?.disconnect();
              }
            },
            { rootMargin: '160px' },
          )
        : null;
    if (observer) observer.observe(el);
    else preload();
    function stop(clear = true) {
      generation++;
      busy = 0;
      if (anim) cancelAnimationFrame(anim);
      anim = 0;
      engine?.stop();
      singing = false;
      pips[frame]?.classList.remove('kb-beat');
      frame = -1;
      direction.textContent = '';
      response = '';
      lit = -1;
      art.forEach((n) => n.classList.remove('kb-moving'));
      el!
        .querySelectorAll('.kb-lit')
        .forEach((n) => n.classList.remove('kb-lit'));
      if (clear) {
        history = '';
        change(empty());
      }
    }
    async function play(input: Press) {
      setCopied('');
      setFallback('');
      if (input === 'stop') {
        stop();
        return;
      }
      const ticket = generation;
      try {
        if (inline) window.dispatchEvent(new Event('keyboard-band-play'));
        preload();
        engine ??= new JamAudio();
        const audio = engine;
        busy++;
        const waiting = window.setTimeout(() => {
          if (alive && generation === ticket && busy) change({ loading: true });
        }, 180);
        try {
          await audio.ready();
        } finally {
          window.clearTimeout(waiting);
        }
        if (!alive || ticket !== generation) return;
        busy--;
        singing = false;
        if (input === 'all') {
          history = keys;
          audio.join();
          change({
            order: keys,
            enabled: [true, true, true, true],
            secret: false,
            loading: false,
            invited: false,
            hint: '四件乐器已就位。按空格，听我唱出 B A N D。',
          });
        } else if (input === 'sing') {
          const line = displayRiff(history) || keys;
          if (mode.invited) audio.join();
          audio.sing(line);
          singing = true;
          change({
            order: line,
            enabled: mode.invited ? [true, true, true, true] : mode.enabled,
            secret: line === secret,
            loading: false,
            invited: false,
            hint:
              line === secret
                ? 'baNaNa！摇响沙锤，跟上我的节拍。'
                : '先顺着唱，再倒着唱。',
          });
        } else {
          const enabled = mode.enabled.slice();
          enabled[input] = !enabled[input];
          audio.track(input, enabled[input]);
          history = (history + keys[input]).slice(-6);
          const order = displayRiff(history);
          const peel = order === secret;
          if (peel) {
            audio.sing(order);
            singing = true;
          }
          change({
            order,
            enabled,
            secret: peel,
            loading: false,
            invited: false,
            hint: peel
              ? 'baNaNa！你找到了会摇沙锤的隐藏乐手。'
              : instruments[input] +
                (enabled[input] ? '加入了乐队。' : '已静音。') +
                '按空格，听我接唱。',
          });
        }
        update();
      } catch {
        if (!alive || ticket !== generation) return;
        stop();
        engine?.dispose();
        engine = undefined;
        change({ hint: '声音没有就绪，请检查网络后再点一次。' });
      }
    }
    const keydown = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.isComposing ||
        e.defaultPrevented
      )
        return;
      const target = e.target as HTMLElement | null;
      if (inline && !el.contains(target)) return;
      if (
        target?.closest(
          'input,textarea,select,[contenteditable="true"],dialog,[role="dialog"]',
        )
      )
        return;
      const key = e.code?.startsWith('Key')
        ? e.code.slice(3)
        : e.key.toUpperCase();
      const ix = key.length === 1 ? keys.indexOf(key) : -1;
      const space = e.code === 'Space' || e.key === ' ';
      if (ix < 0 && !space && e.key !== 'Escape') return;
      if (
        space &&
        target?.closest('a,button:focus-visible') &&
        !target.closest('.kb-pad,.kb-sing,.kb-all')
      )
        return;
      e.preventDefault();
      if (!e.repeat) void play(ix >= 0 ? ix : space ? 'sing' : 'stop');
    };
    const away = () => {
      if (busy || singing || mode.enabled.some(Boolean)) {
        stop(false);
        change({
          enabled: [false, false, false, false],
          loading: false,
          hint: mode.order
            ? '已暂停。旋律还在，按空格就能接唱。'
            : empty().hint,
        });
      }
    };
    const hide = () => {
      if (document.hidden) away();
    };
    const otherAudio = (ev: Event) => {
      if (ev.target instanceof HTMLAudioElement) away();
    };
    action.current = (p) => void play(p);
    window.addEventListener('keydown', keydown);
    window.addEventListener('pagehide', away);
    document.addEventListener('visibilitychange', hide);
    if (inline) document.addEventListener('play', otherAudio, true);
    return () => {
      alive = false;
      observer?.disconnect();
      window.clearTimeout(timeout.current);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('pagehide', away);
      document.removeEventListener('visibilitychange', hide);
      document.removeEventListener('play', otherAudio, true);
      stop(false);
      engine?.dispose();
    };
  }, [inline]);
  async function share() {
    const http =
      location.protocol === 'https:' || location.protocol === 'http:';
    const text = shareLink(
      http ? location.origin : 'https://tscjj.com',
      view.order,
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied('链接已复制');
      setFallback('');
      window.clearTimeout(timeout.current);
      timeout.current = window.setTimeout(() => setCopied(''), 2800);
    } catch {
      setFallback(text);
    }
  }
  const Heading = inline ? 'h2' : 'h1';
  return (
    <section
      className={
        'kb-stage' +
        (inline ? ' kb-inline' : '') +
        (view.secret ? ' kb-special' : '')
      }
      id={inline ? 'keyboard-band' : 'concert'}
      ref={board}
      aria-busy={!ready || view.loading}
      aria-labelledby="kb-heading"
    >
      <noscript>启用 JavaScript 后就能演奏这支乐队。</noscript>
      <div className="kb-rail">
        <div className="kb-brand">
          <b aria-hidden="true">&gt;_</b>KEYBOARD JAM
        </div>
        {inline ? (
          <a href="/band" className="kb-back">
            打开完整舞台
            <ArrowUpRight aria-hidden="true" size={17} />
          </a>
        ) : (
          <a href="/" className="kb-back">
            <Home size={16} aria-hidden="true" />
            徒手拆机甲
          </a>
        )}
      </div>
      <div className="kb-heading">
        <div className="kb-naming">
          <Heading id="kb-heading">键盘乐队</Heading>
          <p>
            敲 B、A、N、D 或点图加入乐器，
            <br className="kb-desktop" />
            再按一次就静音。
          </p>
        </div>
        <div className="kb-transport">
          <div className="kb-tempo" aria-hidden="true">
            <span className="kb-pips">
              {Array.from({ length: 16 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            120 BPM
          </div>
          <button
            disabled={!ready}
            className="kb-btn kb-all"
            onClick={() => action.current('all')}
          >
            <Play size={14} fill="currentColor" aria-hidden="true" />
            全员合奏
          </button>
          <button
            disabled={!ready}
            className="kb-btn"
            onClick={() => action.current('stop')}
            aria-keyshortcuts="Escape"
          >
            <Square size={13} fill="currentColor" aria-hidden="true" />
            停止
          </button>
        </div>
      </div>
      <fieldset className="kb-panels" aria-label="乐器开关">
        {words.map((w, i) => (
          <button
            disabled={!ready}
            type="button"
            key={w}
            className="kb-pad"
            aria-pressed={view.enabled[i]}
            aria-keyshortcuts={keys[i]}
            style={{ '--kb-color': colors[i] } as CSSProperties}
            onClick={() => action.current(i)}
          >
            <span className="kb-padline">
              <kbd>{keys[i]}</kbd>
              <span>{instruments[i]}</span>
              <i aria-hidden="true" />
            </span>
            <Player index={i} inline={inline} />
            <span className="kb-word">{w}</span>
          </button>
        ))}
      </fieldset>
      <div className="kb-reply">
        <div className="kb-singer">
          <Player index={4} inline={inline} />
          <Player index={5} inline={inline} />
        </div>
        <div className="kb-answer">
          <div className="kb-notes">
            <span className="kb-chevron" aria-hidden="true">
              &gt;
            </span>
            <span
              className={'kb-seq' + (view.secret ? ' kb-six' : '')}
              aria-label={view.order || '等待输入'}
            >
              {Array.from(view.order.padEnd(4, '·')).map((l, i) => (
                <b
                  key={i}
                  style={
                    {
                      '--kb-color': colors[keys.indexOf(l)] ?? '#93959d',
                    } as CSSProperties
                  }
                >
                  {l}
                </b>
              ))}
            </span>
            <span className="kb-direction" aria-hidden="true" />
          </div>
          <output aria-live="polite">
            {!ready ? '正在连接键盘…' : view.loading ? '正在调音…' : view.hint}
          </output>
        </div>
        <button
          disabled={!ready}
          className="kb-sing"
          onClick={() => action.current('sing')}
          aria-keyshortcuts="Space"
        >
          <kbd>SPACE</kbd>
          {view.secret
            ? '香蕉接唱'
            : view.invited
              ? '听这段接唱'
              : '让鸭子接唱'}
        </button>
      </div>
      <div className="kb-small">
        <span>
          {inline
            ? '点乐器试试，或打开完整舞台用键盘弹。'
            : '按 Esc 停止并清空。试试用这几个键拼出一种水果。'}
        </span>
        <button
          disabled={!ready}
          className="kb-share"
          onClick={share}
          aria-label={copied || '复制旋律链接'}
        >
          {copied ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Copy size={16} aria-hidden="true" />
          )}
          <output aria-live="polite">{copied || '复制旋律链接'}</output>
        </button>
      </div>
      {fallback && (
        <div className="kb-fallback">
          <label>
            复制这个链接分享旋律
            <input
              aria-label="旋律链接"
              readOnly
              value={fallback}
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => e.currentTarget.select()}
            />
          </label>
        </div>
      )}
    </section>
  );
}
