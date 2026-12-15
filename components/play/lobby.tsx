'use client';

import {
  Check,
  Copy,
  LogIn,
  Plus,
  Wifi,
  WifiOff,
  UsersRound,
  Ticket,
  Armchair,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useState, useCallback, type ReactNode } from 'react';
import { isRoomCode, ROOM_CODE_LENGTH } from '@/lib/multiplayer/protocol';
import type { PlayClient, PlaySnapshot } from '@/lib/multiplayer/client';
import { inviteLink, roomFromUrl } from './use-room';
import { useCue, useMoveCue } from '../games/atlas/sound';
import './play.css';

// Only extract the code. Pasting a URL never navigates away or changes the
// selected game, even if the text contains a different host.
function normalizeCode(input: string) {
  let value = input.trim();
  if (/^https?:\/\//i.test(value)) {
    try {
      value = new URL(value).searchParams.get('room') ?? value;
    } catch {
      return value;
    }
  }
  return value.normalize('NFKC').replace(/[\s-]/g, '').toUpperCase();
}

/**
 * Shared room chrome for every online game: create (with game-specific
 * options) or join by code, the invite link while waiting, and a quiet
 * connection / seats bar once seated.
 */
export function Lobby<V>({
  snap,
  client,
  game,
  options,
  children,
  createLabel = '创建房间',
}: {
  snap: PlaySnapshot<V>;
  client: PlayClient<V>;
  game: string;
  /** Options form; returns the options object when creating. */
  options?: { node: ReactNode; value: () => unknown };
  children?: ReactNode;
  createLabel?: string;
}) {
  const [code, setCode] = useState('');
  const cue = useCue();
  // A room invitation can be pasted into the server-rendered field before React
  // has attached its change handler. Adopt that value on attachment, once.
  const attachCode = useCallback((input: HTMLInputElement | null) => {
    if (input?.value) setCode(normalizeCode(input.value));
  }, []);
  const seats = snap.seats.filter((s) => s.online).length;
  useMoveCue(snap.code ? seats : undefined, seats === 2 ? 'connect' : 'open');
  const timed = game === 'holdem' || game === 'blackjack-duel';
  useEffect(() => {
    const fromUrl = roomFromUrl();
    if (fromUrl && snap.status === 'idle') client.join(fromUrl);
    // Only on mount.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!snap.code) return;
    const u = new URL(location.href);
    if (u.searchParams.get('room') !== snap.code) {
      u.searchParams.set('room', snap.code);
      history.replaceState(null, '', u);
    }
  }, [snap.code]);

  if (!snap.code) {
    const connecting = snap.status === 'connecting';
    const valid = isRoomCode(code);
    const invalid = code.length >= ROOM_CODE_LENGTH && !valid;
    return (
      <section className="play-lobby" aria-label="联机房间">
        <div className="play-postcard" aria-hidden="true" />
        <div className="play-card play-new">
          <h3>
            <UsersRound aria-hidden="true" size={22} />
            开一个房间
          </h3>
          <p className="play-instructions">
            建房后发链接给朋友，或分享六位房间码。
          </p>
          {options && (
            <div className="play-options" data-kind={game}>
              {options.node}
            </div>
          )}
          <button
            type="button"
            className="kit-primary"
            disabled={connecting}
            onClick={() => {
              cue('open');
              client.create(game, options?.value());
            }}
          >
            <Plus size={15} aria-hidden="true" /> {createLabel}
          </button>
        </div>
        <form
          className="play-card play-join"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid && !connecting) {
              cue('open');
              client.join(code);
            }
          }}
        >
          <h3>
            <Ticket size={23} aria-hidden="true" />
            加入房间
          </h3>
          <p className="play-instructions">
            已有邀请？粘贴链接，或输入房间码。
          </p>
          <label className="play-code">
            <span>房间码</span>
            <input
              type="text"
              ref={attachCode}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={invalid}
              aria-describedby={invalid ? 'play-code-error' : undefined}
              placeholder="如 K7M2QX"
              enterKeyHint="go"
              value={code}
              onChange={(e) => setCode(normalizeCode(e.target.value))}
            />
          </label>
          {invalid && (
            <p id="play-code-error" className="kit-bad" role="alert">
              请核对房间码，应为六位字母或数字。
            </p>
          )}
          <button type="submit" disabled={!valid || connecting}>
            <LogIn size={15} aria-hidden="true" /> 加入
          </button>
        </form>
        {snap.status === 'connecting' && (
          <output className="kit-help play-wide">正在连接…</output>
        )}
        {snap.error && (
          <p className="kit-bad play-wide" role="alert">
            {snap.error}
          </p>
        )}
        <p className="play-reminder play-wide">
          <RotateCcw size={16} aria-hidden="true" />
          <span>
            断线后用原浏览器打开同一链接，房间还在就能回座。
            {timed
              ? '断线期间行动计时照常继续。'
              : '有房间码就能入座，请私下分享。'}
          </span>
        </p>
      </section>
    );
  }
  return (
    <>
      <RoomBar snap={snap} timed={timed} />
      {snap.error && (
        <p className="kit-bad" role="alert">
          {snap.error}
        </p>
      )}
      {children}
    </>
  );
}

function RoomBar<V>({
  snap,
  timed,
}: {
  snap: PlaySnapshot<V>;
  timed: boolean;
}) {
  const cue = useCue();
  const [codeCopy, copyCode] = useState<'ready' | 'sent' | 'manual'>('ready');
  useEffect(() => {
    if (codeCopy !== 'sent') return;
    const t = setTimeout(() => copyCode('ready'), 1800);
    return () => clearTimeout(t);
  }, [codeCopy]);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  const waiting = snap.seats.some((s) => !s.taken);
  const link = snap.code ? inviteLink(snap.code) : '';
  const online = snap.status === 'open';
  return (
    <div className="play-bar" data-waiting={waiting} aria-live="polite">
      <span className={`play-conn${online ? ' is-on' : ''}`}>
        {online ? (
          <Wifi size={14} aria-hidden="true" />
        ) : (
          <WifiOff size={14} aria-hidden="true" />
        )}
        {online ? '已连接' : '重新连接中…'}
      </span>
      <span className="play-room">
        房间 <strong className="kit-mono">{snap.code}</strong>
        <button
          type="button"
          className="play-copy-code"
          aria-label={codeCopy === 'sent' ? '房间码已复制' : '复制房间码'}
          title="复制房间码"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(snap.code ?? '');
              copyCode('sent');
              cue('select');
            } catch {
              copyCode('manual');
            }
          }}
        >
          {codeCopy === 'sent' ? <Check size={15} /> : <Copy size={15} />}
        </button>
        {codeCopy === 'manual' && <small>可选中上方房间码复制</small>}
      </span>
      <span className="play-seats">
        {snap.seats.map((s, i) => (
          <span
            key={i}
            className={`play-seat${s.online ? ' is-on' : ''}${i === snap.seat ? ' is-me' : ''}`}
          >
            <Armchair size={15} aria-hidden="true" />
            {s.taken ? s.name : '空位'}
            {i === snap.seat && '（你）'}
            {s.taken && !s.online && ' · 离线'}
          </span>
        ))}
      </span>
      {waiting && (
        <span className="play-invite">
          <span>等朋友入座</span>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                cue('select');
                setCopied(true);
                setManual(false);
              } catch {
                setCopied(false);
                setManual(true);
              }
            }}
          >
            {copied ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            {copied ? '已复制' : '复制邀请链接'}
          </button>
          {manual && (
            <label className="play-manual">
              请手动复制邀请链接
              <input
                type="text"
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
                onClick={(e) => e.currentTarget.select()}
              />
            </label>
          )}
        </span>
      )}
      {(!online || snap.seats.some((s) => s.taken && !s.online)) && (
        <span className="play-reconnect">
          {!online
            ? '连接恢复后请核对局面，再重新操作。'
            : '对方已断线，正在等待回座。'}
          {timed && '行动计时不会暂停。'}
        </span>
      )}
    </div>
  );
}
