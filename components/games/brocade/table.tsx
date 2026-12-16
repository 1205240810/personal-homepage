'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  CARDS,
  GEMS,
  GOLD,
  GOLD_NAME,
  NOBLES,
  RESERVE_LIMIT,
  TOKEN_LIMIT,
  bonuses,
  hasAction,
  payment,
  points,
  tokenCount,
  type BrocadeView,
  type Gem,
  type Move,
  type Player,
  type Side,
} from '@/lib/games/brocade';
import { MOTIF, Spool, Swatch } from './art';
import { Check } from 'lucide-react';
import { useCue, useMoveCue } from '../atlas/sound';
import { quote, threadList } from '@/lib/games/brocade-quotes';
import './brocade.css';

const TIER = ['作坊', '绣庄', '名品'] as const;
const gemName = (g: number) => (g === GOLD ? GOLD_NAME : GEMS[g].name);

export function Chip({
  g,
  n,
  small,
  labeled,
}: {
  g: number;
  n?: number;
  small?: boolean;
  labeled?: boolean;
}) {
  return (
    <span
      className={`bc-chip g${g}${small ? ' is-small' : ''}${!small && n === undefined ? ' is-spool' : ''}`}
      aria-hidden={labeled}
      aria-label={
        labeled ? undefined : `${gemName(g)}${n !== undefined ? ` ${n}` : ''}`
      }
    >
      {!small && n === undefined && <Spool />}
      {!labeled && (
        <b>{n !== undefined ? n : g === GOLD ? '金' : GEMS[g].glyph}</b>
      )}
    </span>
  );
}

const cardLabel = (id: number) => {
  if (id < 0) return `暗订的${TIER[-1 - id]}`;
  const c = CARDS[id];
  return `${TIER[c.tier]}·${GEMS[c.color].name} ${c.points} 分，需 ${c.cost
    .map((n, g) => (n ? `${GEMS[g].name}${n}` : ''))
    .filter(Boolean)
    .join(' ')}`;
};

export function CardFace({ id }: { id: number }) {
  if (id < 0)
    return (
      <span
        className={`bc-card is-back t${-1 - id}`}
        aria-label={`暗订的${TIER[-1 - id]}`}
      >
        <Swatch index={7} />
        <b>{TIER[-1 - id]}</b>
      </span>
    );
  const c = CARDS[id];
  return (
    <span
      className={`bc-card t${c.tier} g${c.color}`}
      aria-label={`${TIER[c.tier]}·${GEMS[c.color].name}${c.points ? ` ${c.points} 分` : ''}，需 ${c.cost
        .map((n, g) => (n ? `${GEMS[g].name}${n}` : ''))
        .filter(Boolean)
        .join(' ')}`}
    >
      <Swatch index={c.color} />
      <span className="bc-card-top">
        <b>{c.points || null}</b>
        <Chip g={c.color} small />
      </span>
      <span className="bc-cost">
        {c.cost.map((n, g) => (n ? <Chip key={g} g={g} n={n} small /> : null))}
      </span>
    </span>
  );
}

function Summary({
  p,
  name,
  active,
  mine,
}: {
  p: BrocadeView['players'][number];
  name: ReactNode;
  active?: boolean;
  mine?: boolean;
}) {
  const b = bonuses(p);
  return (
    <div
      className={`bc-summary${active ? ' is-active' : ''}${mine ? ' is-mine' : ' is-other'}`}
    >
      <header>
        <strong>{name}</strong>
        <span key={points(p)} className="bc-pts">
          {points(p)} <small>/ 15 分</small>
        </span>
        <span className="kit-help">
          丝线 {tokenCount(p)}/10 · 预订 {p.reserved.length}/3
        </span>
      </header>
      <div className="bc-progress" aria-hidden="true">
        <span style={{ width: Math.min(100, (points(p) / 15) * 100) + '%' }} />
      </div>
      <div className="bc-holdings">
        <span className="bc-axis">
          <span>折扣</span>
          <span>丝线</span>
        </span>
        {[0, 1, 2, 3, 4].map((g) => (
          <span
            key={g}
            className="bc-hold"
            title={`${GEMS[g].name}：加成 ${b[g]}，丝线 ${p.tokens[g]}`}
          >
            <span key={`b${b[g]}`} className={`bc-bonus g${g}`}>
              {GEMS[g].glyph} {b[g]}
            </span>
            <Chip key={`t${p.tokens[g]}`} g={g} n={p.tokens[g]} small />
          </span>
        ))}
        <span className="bc-hold">
          <span className="bc-gold-name">金线</span>
          <Chip g={GOLD} n={p.tokens[GOLD]} small />
        </span>
      </div>
    </div>
  );
}

type Sel = { kind: 'card'; id: number } | { kind: 'deck'; tier: number } | null;

/** 锦绣织造牌桌：点丝线凑一手再「拿取」；点作品选择购入或预订；点牌堆背面暗订。 */
export function BrocadeTable({
  v,
  positionKey,
  disabled,
  names,
  onMove,
  status,
  footer,
}: {
  v: BrocadeView;
  positionKey?: unknown;
  disabled?: boolean;
  names: [string, string];
  onMove: (m: Move) => boolean | void;
  status?: ReactNode;
  footer?: ReactNode;
}) {
  const me = (v.you ?? 0) as Side;
  const opp = (1 - me) as Side;
  const live = !disabled && v.phase === 'play' && v.toPlay === me;
  const mine = v.players[me] as Player;
  const position = positionKey ?? v;
  const cue = useCue();
  useMoveCue(
    v.phase + '/' + v.toPlay + '/' + (v.last?.move.t ?? ''),
    v.last?.noble !== undefined
      ? 'connect'
      : v.last?.move.t === 'buy'
        ? 'place'
        : v.last?.move.t === 'reserve'
          ? 'deal'
          : v.last?.move.t === 'pass'
            ? 'pass'
            : 'chip',
  );
  const held = bonuses(mine);
  const empty = (generation: number) => ({
    position,
    live,
    generation,
    gems: [] as Gem[],
    sel: null as Sel,
    ret: [] as number[],
    pending: null as Move | null,
  });
  const [draft, setDraft] = useState(() => empty(0));
  let current = draft;
  if (draft.position !== position || draft.live !== live) {
    current = empty(draft.generation + 1);
    setDraft(current);
  }
  const submitted = useRef<number | null>(null);
  const { gems, sel, ret, pending } = current;
  const setGems = (gems: Gem[]) => setDraft((d) => ({ ...d, gems }));
  const setSel = (sel: Sel) => setDraft((d) => ({ ...d, sel }));
  const setRet = (ret: number[]) => setDraft((d) => ({ ...d, ret }));
  const setPending = (pending: Move | null) =>
    setDraft((d) => ({ ...d, pending }));
  const reset = () => setDraft(empty(current.generation));
  const cancel = () => {
    cue('erase');
    reset();
  };
  const send = (m: Move) => {
    if (!live || submitted.current === current.generation) return;
    submitted.current = current.generation;
    reset();
    if (onMove(m) === false) submitted.current = null;
  };
  const gained = [0, 0, 0, 0, 0, 0];
  if (pending?.t === 'take') pending.gems.forEach((g) => gained[g]++);
  if (pending?.t === 'reserve' && v.bank[GOLD] > 0) gained[GOLD]++;
  const after = mine.tokens.map(
    (n, g) => n + gained[g] - ret.filter((x) => x === g).length,
  );
  const over = pending
    ? mine.tokens.reduce((a, b) => a + b, 0) +
      gained.reduce((a, b) => a + b, 0) -
      TOKEN_LIMIT
    : 0;
  const submit = (m: Move) => {
    if (!live || submitted.current === current.generation) return;
    const total =
      mine.tokens.reduce((a, b) => a + b, 0) +
      (m.t === 'take'
        ? m.gems.length
        : m.t === 'reserve' && v.bank[GOLD] > 0
          ? 1
          : 0);
    if (m.t !== 'buy' && total > TOKEN_LIMIT) {
      cue('hint');
      setPending(m);
      setRet([]);
      return;
    }
    send(m);
  };
  const avail = [0, 1, 2, 3, 4].filter((g) => v.bank[g] > 0).length;
  const takeOk =
    (gems.length === 2 && gems[0] === gems[1] && v.bank[gems[0]] >= 4) ||
    (new Set(gems).size === gems.length &&
      gems.length === Math.min(3, avail) &&
      gems.length > 0);
  const clickBank = (g: Gem) => {
    if (!live || pending || submitted.current === current.generation) return;
    setSel(null);
    const count = gems.filter((x) => x === g).length;
    cue(count && !(gems.length === 1 && v.bank[g] >= 4) ? 'erase' : 'lift', g);
    if (count) {
      // Second click on the same colour turns it into a pair when allowed.
      if (gems.length === 1 && v.bank[g] >= 4) setGems([g, g]);
      else setGems(gems.filter((x) => x !== g));
      return;
    }
    if (gems.length === 2 && gems[0] === gems[1]) return setGems([g]);
    if (gems.length < 3) setGems([...gems, g]);
  };
  const selCard = sel?.kind === 'card' ? sel.id : null;
  const price = selCard === null ? null : quote(mine, selCard, v.nobles);
  const canBuy = !!price?.pay;
  const bonusId = selCard !== null ? CARDS[selCard].color : null;
  const selectCard = (id: number) => {
    if (!live || pending || submitted.current === current.generation) return;
    cue(selCard === id ? 'erase' : 'flip', CARDS[id].color);
    setGems([]);
    setSel(selCard === id ? null : { kind: 'card', id });
  };
  const decision = useRef<HTMLDivElement>(null);
  // On a narrow screen the top shelf can be a screenful away from the
  // receipt. Reveal only the confirmation, never scroll between spool taps.
  const reviewing = !!sel || !!pending || takeOk;
  useEffect(() => {
    const tray = decision.current;
    if (!tray || !reviewing) return;
    const box = tray.getBoundingClientRect();
    if (box.bottom > window.innerHeight || box.top < 0)
      tray.scrollIntoView?.({
        block: 'nearest',
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')
          .matches
          ? 'instant'
          : 'smooth',
      });
  }, [reviewing, sel, pending]);
  const mineCanTake = !pending && gems.length > 0;
  const newStock = {
    ...mine,
    tokens: mine.tokens.map((n, g) => n + gems.filter((x) => x === g).length),
  };
  const previewTake = !!(takeOk && tokenCount(newStock) <= TOKEN_LIMIT);
  const affordable = (p: Player) =>
    [...v.market.flat(), ...p.reserved].filter(
      (id) => id != null && id >= 0 && payment(p, id),
    ).length;
  const nowBuy = affordable(mine);
  const afterwards = previewTake ? affordable(newStock) : null;
  const mainHint = mineCanTake
    ? takeOk
      ? afterwards === null
        ? '手中会超过 10 枚，拿取后要退线。'
        : '按当前牌面，拿取后可买 ' + afterwards + ' 件。下一回合才能购入。'
      : '再选 ' +
        (Math.min(3, avail) - gems.length) +
        ' 种不同的颜色' +
        (gems.length === 1 && v.bank[gems[0]] >= 4
          ? '，或再点一次拿同色两枚。'
          : '。')
    : sel?.kind === 'deck'
      ? '暗订后只有你能看到织品' +
        (v.bank[GOLD] ? '，另得一枚金线。' : '。金线已取完。')
      : null;
  const canReserve = mine.reserved.length < RESERVE_LIMIT;
  return (
    <div className="bc-table">
      <div className="bc-gallery">
        <Summary
          p={v.players[opp]}
          name={names[opp]}
          active={v.toPlay === opp && v.phase === 'play'}
        />
        {v.players[opp].reserved.length > 0 && (
          <div className="bc-reserved is-opp" aria-label="对方预订">
            {v.players[opp].reserved.map((id, k) => (
              <CardFace key={k} id={id} />
            ))}
          </div>
        )}
        <div className="bc-nobles" aria-label="宫廷贵客">
          {v.nobles.map((id) => {
            const goal = NOBLES[id].need;
            const short = goal.reduce(
              (sum, n, g) => sum + Math.max(0, n - held[g]),
              0,
            );
            return (
              <span
                key={id}
                className={
                  'bc-noble' +
                  (price?.pay && price.guest === id ? ' is-coming' : '')
                }
                aria-label={`贵客 3 分，需加成 ${NOBLES[id].need
                  .map((n, g) => (n ? `${GEMS[g].name}${n}` : ''))
                  .filter(Boolean)
                  .join(' ')}`}
              >
                <Swatch index={6} />
                <strong>
                  {price?.pay && price.guest === id ? '登门 +3' : '贵客 +3'}
                </strong>
                <span className="bc-visit">
                  {goal.map((n, g) =>
                    n ? (
                      <span key={g} className={'bc-bonus g' + g}>
                        {GEMS[g].glyph}
                        {n}
                        {held[g] >= n && <Check size={10} />}
                      </span>
                    ) : null,
                  )}
                </span>
                <small>{short ? '差 ' + short + ' 件' : '已达成'}</small>
              </span>
            );
          })}
        </div>
      </div>
      <div className="bc-market">
        {[2, 1, 0].map((t) => (
          <div key={t} className="bc-tier">
            <button
              type="button"
              className={`bc-deck t${t}${sel?.kind === 'deck' && sel.tier === t ? ' is-selected' : ''}`}
              disabled={!live || !v.deckCounts[t] || !canReserve || !!pending}
              onClick={() => {
                cue('flip', t);
                setGems([]);
                setSel(
                  sel?.kind === 'deck' && sel.tier === t
                    ? null
                    : { kind: 'deck', tier: t },
                );
              }}
              aria-label={`${TIER[t]}牌堆 ${v.deckCounts[t]} 张${live ? '：点选可暗订' : ''}`}
            >
              <Swatch index={7} />
              <b>{TIER[t]}</b>
              <i>{v.deckCounts[t]}</i>
            </button>
            {v.market[t].map((id, k) =>
              id === null ? (
                <span key={k} className="bc-card is-empty" />
              ) : (
                <button
                  key={id}
                  type="button"
                  className={`bc-pick${selCard === id ? ' is-selected' : ''}${payment(mine, id) ? ' can-buy' : ''}`}
                  aria-label={cardLabel(id)}
                  disabled={!live || !!pending}
                  aria-pressed={selCard === id}
                  onClick={() => selectCard(id)}
                >
                  <CardFace id={id} />
                </button>
              ),
            )}
          </div>
        ))}
      </div>
      <div className="bc-tray">
        <Summary p={v.players[me]} name={names[me]} active={live} mine />
        <div className="bc-bank" aria-label="丝线库">
          {[0, 1, 2, 3, 4].map((g) => {
            const n = gems.filter((x) => x === g).length;
            return (
              <button
                key={g}
                type="button"
                className={`bc-bank-pile${n ? ' is-selected' : ''}`}
                disabled={!live || !v.bank[g] || !!pending}
                onClick={() => clickBank(g as Gem)}
                aria-label={`${GEMS[g].name}，剩 ${v.bank[g]}${n ? `，已选 ${n}` : ''}`}
              >
                <Chip g={g} />
                <span>{GEMS[g].name}</span>
                <i>{v.bank[g]}</i>
                {n > 0 && <em>+{n}</em>}
              </button>
            );
          })}
          <span className="bc-bank-pile is-gold">
            <Chip g={GOLD} />
            <span>金线</span>
            <i>{v.bank[GOLD]}</i>
          </span>
        </div>
        <div className="bc-decision" ref={decision}>
          {v.phase === 'play' && v.players.some((p) => points(p) >= 15) && (
            <strong>本轮最后一手，出手后结算。</strong>
          )}
          {live && !pending && price && bonusId !== null && selCard !== null ? (
            <div className="bc-invoice" aria-live="polite">
              <Swatch index={bonusId} />
              <div>
                <strong>
                  {MOTIF[bonusId]} · {GEMS[bonusId].name}折扣 +1{' '}
                  {price.points > 0 && ' · 声望 +' + price.points}
                  {price.guest !== undefined && '（含贵客）'}
                </strong>
                <p>
                  <span>标价 {threadList(CARDS[selCard].cost)}。</span>
                  {threadList(price.discount)
                    ? '抵扣 ' + threadList(price.discount) + '。'
                    : ''}
                  {price.pay ? (
                    threadList(price.pay) ? (
                      '实付 ' + threadList(price.pay) + '。'
                    ) : (
                      '无需付线。'
                    )
                  ) : (
                    <>
                      缺 {threadList(price.deficits)}。
                      {price.gold ? '金线能补 ' + price.gold + ' 枚，' : ''}还差{' '}
                      {price.short} 枚。
                    </>
                  )}
                </p>
                {!mine.reserved.includes(selCard) && !canReserve && (
                  <p>预订已满，先购入预订中的织品。</p>
                )}
              </div>
            </div>
          ) : mainHint && !pending ? (
            <output className="bc-status">{mainHint}</output>
          ) : (
            !pending &&
            status && (
              <p className="bc-status" aria-live="polite">
                {status}
                {live && (
                  <small>
                    {nowBuy
                      ? '带绿标的 ' + nowBuy + ' 件可以买入。'
                      : '点同色两次可取一对，需库存至少 4 枚。'}
                  </small>
                )}
              </p>
            )
          )}
          {live && !pending && (
            <div className="kit-row bc-actions">
              {!hasAction(v, me) && (
                <button
                  type="button"
                  className="kit-primary"
                  onClick={() => submit({ t: 'pass' })}
                >
                  无可执行行动：过牌
                </button>
              )}
              {gems.length > 0 && (
                <button
                  type="button"
                  className={takeOk ? 'kit-primary' : undefined}
                  disabled={!takeOk}
                  data-shortcut="t"
                  onClick={() => submit({ t: 'take', gems })}
                >
                  拿取 {gems.map((g) => GEMS[g].glyph).join('')}
                </button>
              )}
              {selCard !== null && (
                <>
                  <button
                    type="button"
                    className={canBuy ? 'kit-primary' : undefined}
                    disabled={!canBuy}
                    data-shortcut="b"
                    onClick={() => submit({ t: 'buy', card: selCard })}
                  >
                    购入
                  </button>
                  {!mine.reserved.includes(selCard) && (
                    <button
                      type="button"
                      disabled={!canReserve}
                      onClick={() => submit({ t: 'reserve', card: selCard })}
                    >
                      预订{v.bank[GOLD] > 0 ? '（得金线）' : ''}
                    </button>
                  )}
                </>
              )}
              {sel?.kind === 'deck' && (
                <button
                  type="button"
                  className="kit-primary"
                  onClick={() =>
                    submit({ t: 'reserve', card: null, tier: sel.tier })
                  }
                >
                  暗订一张{TIER[sel.tier]}
                </button>
              )}
              {(gems.length > 0 || sel) && (
                <button type="button" onClick={cancel}>
                  取消
                </button>
              )}
            </div>
          )}
          {live && pending && (
            <fieldset className="bc-return" aria-label="退还丝线">
              <span>
                超过 10 枚，请点选退还 {over} 枚（已选 {ret.length}）
                {ret.length > 0 && ' · ' + ret.map(gemName).join('、')}
              </span>
              {[0, 1, 2, 3, 4, 5].map((g) =>
                after[g] > 0 ? (
                  <button
                    key={g}
                    type="button"
                    className="bc-pick"
                    aria-label={`退还${gemName(g)}（剩 ${after[g]} 枚）`}
                    disabled={ret.length >= over}
                    onClick={() => {
                      cue('chip', g);
                      setRet([...ret, g]);
                    }}
                  >
                    <Chip g={g} n={after[g]} />
                  </button>
                ) : null,
              )}
              <button
                type="button"
                className="kit-primary"
                disabled={ret.length !== over}
                onClick={() => {
                  const m = { ...pending, ret } as Move;
                  send(m);
                }}
              >
                确认
              </button>
              {ret.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    cue('undo');
                    setRet(ret.slice(0, -1));
                  }}
                >
                  撤回一枚
                </button>
              )}
              <button type="button" onClick={cancel}>
                取消
              </button>
            </fieldset>
          )}
        </div>
        {mine.reserved.length > 0 && (
          <div className="bc-reserved" aria-label="你的预订">
            {mine.reserved.map((id) => (
              <button
                key={id}
                type="button"
                className={`bc-pick${selCard === id ? ' is-selected' : ''}${payment(mine, id) ? ' can-buy' : ''}`}
                aria-label={`你的预订：${cardLabel(id)}`}
                disabled={!live || !!pending}
                aria-pressed={selCard === id}
                onClick={() => selectCard(id)}
              >
                <CardFace id={id} />
              </button>
            ))}
          </div>
        )}
      </div>
      {footer && <div className="bc-foot">{footer}</div>}
    </div>
  );
}
