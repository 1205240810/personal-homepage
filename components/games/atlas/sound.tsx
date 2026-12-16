'use client';
import { useGameDialog } from './use-game-dialog';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Music2, VolumeX, Volume2, SlidersHorizontal, X } from 'lucide-react';
import { isPlainObject, loadJson, saveJson } from '@/lib/games/kit';
import { SCORES, type GameCue, type ScoreId } from '@/lib/games/score';
import { useHydrated } from '../kit';
import { SoundRack } from './audio-engine';
import './sound.css';

type Mixer = { music: boolean; sound: boolean; volume: number; fx: number };
const DEFAULT: Mixer = { music: false, sound: false, volume: 34, fx: 46 };
export const MIXER_KEY = 'tscjj:arcade:mix:v1';
const valid = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 100;
export function readMixer(v: unknown): Mixer | null {
  if (
    !isPlainObject(v) ||
    typeof v.music !== 'boolean' ||
    typeof v.sound !== 'boolean' ||
    !valid(v.volume) ||
    !valid(v.fx)
  )
    return null;
  return { music: v.music, sound: v.sound, volume: v.volume, fx: v.fx };
}

type Cue = (kind: GameCue, index?: number) => void;
const CueContext = createContext<Cue>(() => {});
export const useCue = () => useContext(CueContext);
/** Cues for boards shared with online play. A change in a public move token
 * is enough, so a rerender or clock tick never plays an extra sound. */
export function useMoveCue(
  token: string | number | undefined,
  cue: GameCue = 'place',
) {
  const previous = useRef(token);
  const play = useCue();
  useEffect(() => {
    if (
      token !== undefined &&
      previous.current !== undefined &&
      token !== previous.current
    )
      play(cue);
    previous.current = token;
  }, [play, cue, token]);
}

type Panel = {
  id: ScoreId;
  mix: Mixer;
  change: (m: Partial<Mixer>) => void;
  failed: boolean;
  musicOnly: boolean;
};
const PanelContext = createContext<Panel | null>(null);
export function GameAudio({
  id,
  children,
  musicOnly = false,
}: {
  id: ScoreId;
  children: ReactNode;
  musicOnly?: boolean;
}) {
  const hydrated = useHydrated();
  const [settings, setMix] = useState(() =>
    loadJson(MIXER_KEY, readMixer, () => DEFAULT),
  );
  const mix = hydrated ? settings : DEFAULT;
  const [failed, setFailed] = useState(false);
  const rack = useRef<SoundRack | null>(null);
  const state = useRef(settings);

  const play = useCallback<Cue>(
    (kind, i) => {
      if (!musicOnly && state.current.sound && !document.hidden)
        rack.current?.cue(kind, i);
    },
    [musicOnly],
  );
  const sync = useCallback(
    (gesture: boolean) => {
      const s = state.current;
      const music = s.music ? s.volume / 100 : 0;
      const fx = s.sound && !musicOnly ? s.fx / 100 : 0;
      try {
        if (gesture && !rack.current && (music || fx))
          rack.current = new SoundRack(SCORES[id]);
        const r = rack.current;
        if (r)
          void r.set(music, fx, !document.hidden).catch(() => {
            if (rack.current === r) setFailed(true);
          });
      } catch {
        setFailed(true);
      }
    },
    [musicOnly, id],
  );
  useEffect(() => {
    // Recall settings only. The browser never gets a context on page load.
    const unlock = (e: Event) => {
      if (
        !e.isTrusted ||
        document.hidden ||
        !(e.target instanceof Element) ||
        !e.target.closest(
          '.game-stage,.blackjack-integrated-table,.blackjack-room-shell .bj-lobby',
        )
      )
        return;
      if (!rack.current) sync(true);
    };
    const visibility = () => sync(false);
    const destroy = () => {
      rack.current?.close();
      rack.current = null;
    };
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);
    document.addEventListener('click', unlock, true);
    window.addEventListener('pagehide', destroy);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('pointerdown', unlock, true);
      document.removeEventListener('keydown', unlock, true);
      document.removeEventListener('click', unlock, true);
      window.removeEventListener('pagehide', destroy);
      destroy();
    };
  }, [sync]);
  function change(patch: Partial<Mixer>) {
    const next = { ...state.current, ...patch };
    state.current = next;
    setMix(next);
    saveJson(MIXER_KEY, next);
    setFailed(false);
    sync(true);
    if (patch.sound && next.fx) play('connect');
  }
  return (
    <CueContext.Provider value={play}>
      <PanelContext.Provider value={{ id, mix, change, failed, musicOnly }}>
        {children}
      </PanelContext.Provider>
    </CueContext.Provider>
  );
}

export function SoundControl({
  onActive,
}: { onActive?: (active: boolean) => void } = {}) {
  const ctx = useContext(PanelContext);
  const pop = useGameDialog();
  const target = useRef<HTMLButtonElement>(null);
  if (!ctx) return null;
  const { id, mix, change, failed, musicOnly } = ctx;
  const score = SCORES[id];
  const channels = musicOnly
    ? (['music'] as const)
    : (['music', 'sound'] as const);
  return (
    <div className="atlas-audio">
      <button
        ref={target}
        type="button"
        className="atlas-utility"
        aria-label={musicOnly ? '声音设置，背景音乐' : '声音设置，音乐和音效'}
        aria-haspopup="dialog"
        title={score.title + ' · 音频设置'}
        data-on={mix.music || (!musicOnly && mix.sound)}
        onClick={() => {
          pop.current?.showModal();
          onActive?.(true);
        }}
      >
        {mix.music ? (
          <Music2 size={17} />
        ) : !musicOnly && mix.sound ? (
          <Volume2 size={17} />
        ) : (
          <VolumeX size={17} />
        )}
        <span>声音</span>
      </button>
      <dialog
        ref={pop}
        className="atlas-pop atlas-mix"
        aria-label="声音设置"
        onClose={() => {
          onActive?.(false);
          target.current?.focus({ preventScroll: true });
        }}
      >
        <div className="atlas-pop-head">
          <strong>
            <SlidersHorizontal size={16} />
            声音设置
          </strong>
          <button
            type="button"
            onClick={() => pop.current?.close()}
            aria-label="收起声音设置"
          >
            <X size={18} />
          </button>
        </div>
        <div className="atlas-track">
          <i
            aria-hidden="true"
            style={{
              backgroundImage: 'url(/art/arcade/atlas/' + id + '-sm.webp)',
            }}
          />
          <div>
            <strong>{score.title}</strong>
            <small>游戏原声 · {score.bpm} BPM</small>
          </div>
        </div>
        {channels.map((k) => {
          const music = k === 'music',
            name = music ? '背景音乐' : '操作音效',
            vol = music ? 'volume' : 'fx';
          return (
            <div key={k} className="atlas-channel">
              <button
                type="button"
                role="switch"
                aria-checked={mix[k]}
                aria-label={name}
                onClick={() =>
                  change({ [k]: !mix[k], [vol]: mix[vol] || DEFAULT[vol] })
                }
              >
                {name}
                <b aria-hidden="true" />
              </button>
              <label>
                <input
                  aria-label={name + '音量'}
                  type="range"
                  min="0"
                  max="100"
                  value={mix[vol]}
                  onChange={(e) =>
                    change({
                      [vol]: e.target.valueAsNumber,
                      [k]: e.target.valueAsNumber > 0,
                    })
                  }
                />
                <span>{mix[vol]}%</span>
              </label>
            </div>
          );
        })}
        <p>
          {failed
            ? '暂时无法播放声音。请检查浏览器的声音权限。'
            : musicOnly
              ? '牌桌音效可在牌局里单独切换。'
              : '设置保存在这台设备上。切换到其他页面时音乐暂停。'}
        </p>
      </dialog>
    </div>
  );
}
