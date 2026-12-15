'use client';
import { useRef, useState, type RefObject, type KeyboardEvent } from 'react';
import { Check, Undo2 } from 'lucide-react';
import { BLACK, WHITE, coordName, group } from '@/lib/games/go';
import { useBoardViewport } from '../kit';
import { usePersistedSetting } from '../prefs';
import { useCue } from './sound';

function starPoints(n: number) {
  const e = n >= 13 ? 3 : 2;
  const mid = (n - 1) >> 1;
  const xs = n >= 13 ? [e, mid, n - 1 - e] : [e, n - 1 - e];
  const s = new Set<number>();
  for (const x of xs) for (const y of xs) s.add(y * n + x);
  if (n === 9) s.add(mid * n + mid);
  return s;
}

const yesNo = (v: unknown): v is boolean => typeof v === 'boolean';
type Marker = { revision: unknown; point: number };
type Props = {
  n: number;
  cells: Uint8Array | number[];
  moves: number[];
  revision: unknown;
  boardRef?: RefObject<HTMLFieldSetElement | null>;
  focus?: number;
  onFocus?: (p: number) => void;
  phase: 'play' | 'scoring' | 'over';
  dead: ReadonlySet<number>;
  onPlay: (p: number) => void;
  side: number;
  canPlace: boolean;
  online?: boolean;
  disabled?: boolean;
  territory?: Int8Array;
  judging?: boolean;
  ownership?: number[];
  region?: readonly number[];
  target?: number;
  clue?: number;
};

/** Only public intersections reach this view. Local inspection and tentative
 * placements must never survive a changed position or reach the relay. */
export function GoGrid({
  n,
  cells,
  moves,
  revision,
  boardRef,
  focus,
  onFocus,
  phase,
  dead,
  onPlay,
  side,
  canPlace,
  online,
  disabled,
  territory,
  judging,
  ownership,
  region,
  target,
  clue,
}: Props) {
  const fallback = useRef<HTMLFieldSetElement>(null);
  const ref = boardRef ?? fallback;
  useBoardViewport(ref);
  const cue = useCue();
  const [cursor, setCursor] = useState(Math.floor((n * n) / 2));
  const [examined, look] = useState<Marker | null>(null);
  const [ask, change] = useState(false);
  usePersistedSetting('go-confirm-point', ask, change, yesNo);
  const [pending, prepare] = useState<Marker | null>(null);
  const inspect =
    examined &&
    examined.revision === revision &&
    phase === 'play' &&
    cells[examined.point]
      ? examined.point
      : -1;
  const choice =
    ask &&
    canPlace &&
    phase === 'play' &&
    pending &&
    pending.revision === revision &&
    !cells[pending.point]
      ? pending.point
      : -1;
  const area =
    inspect < 0
      ? null
      : group(
          cells instanceof Uint8Array ? cells : Uint8Array.from(cells),
          n,
          inspect,
        );
  const stones = new Set(area?.stones);
  const regionSet = new Set(region);
  const stars = starPoints(n);
  const last = moves.at(-1);
  const pointer = focus ?? (cursor < n * n ? cursor : Math.floor((n * n) / 2));
  const aim = onFocus ?? setCursor;
  function drop(p: number) {
    prepare(null);
    look(null);
    onPlay(p);
  }
  function press(p: number) {
    if (disabled) return;
    if (phase === 'scoring') {
      drop(p);
      return;
    }
    if (phase !== 'play') return;
    if (cells[p]) {
      prepare(null);
      look(inspect === p ? null : { revision, point: p });
      cue('select');
      return;
    }
    if (!canPlace) return;
    look(null);
    if (!ask || p === choice || (region && !regionSet.has(p))) {
      drop(p);
      return;
    }
    prepare({ revision, point: p });
    cue('lift');
  }
  function onKey(e: KeyboardEvent<HTMLButtonElement>, p: number) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'Escape') {
      look(null);
      prepare(null);
      return;
    }
    const x = p % n;
    const steps: Record<string, number> = {
      ArrowUp: -n,
      ArrowDown: n,
      ArrowLeft: x ? -1 : 0,
      ArrowRight: x < n - 1 ? 1 : 0,
      Home: -x,
      End: n - 1 - x,
    };
    const step = steps[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const q = p + step;
    if (q >= 0 && q < n * n)
      ref.current
        ?.querySelector<HTMLButtonElement>('[data-pt="' + q + '"]')
        ?.focus();
  }
  return (
    <div className="go-mat">
      <fieldset
        className={`go-board go-kaya${phase === 'scoring' ? ' is-scoring' : ''}${judging ? ' is-judging' : ''}`}
        style={{ ['--n' as string]: n }}
        ref={ref}
        disabled={disabled}
        data-side={canPlace && phase === 'play' ? side : 0}
        aria-label={`${n} 路${online ? '联机' : ''}棋盘。方向键移动，回车落子。`}
      >
        {Array.from({ length: n * n }, (_, p) => {
          const x = p % n,
            y = Math.floor(p / n),
            c = cells[p],
            owner = territory?.[p] ?? 0,
            weight = ownership?.[p] ?? 0;
          const cls = [
            'go-pt',
            x === 0 && 'is-l',
            x === n - 1 && 'is-r',
            y === 0 && 'is-t',
            y === n - 1 && 'is-b',
            stars.has(p) && 'is-star',
            regionSet.has(p) && !c && 'is-region',
            region && !regionSet.has(p) && 'is-outside',
            area?.libs.has(p) && 'is-liberty',
            stones.has(p) && 'is-chain',
            clue === p && !c && 'is-clue',
            choice === p && 'is-proposed',
          ]
            .filter(Boolean)
            .join(' ');
          const label =
            coordName(n, p) +
            (c === BLACK ? ' 黑子' : c === WHITE ? ' 白子' : '') +
            (dead.has(p) ? '（死）' : '') +
            (last === p ? '，上一手' : '') +
            (target === p ? '，目标棋块' : '') +
            (area?.libs.has(p) ? '，气口' : '') +
            (choice === p ? '，再次点按落子' : '');
          return (
            <button
              type="button"
              key={p}
              data-pt={p}
              className={cls}
              tabIndex={pointer === p ? 0 : -1}
              aria-label={label}
              onClick={() => press(p)}
              onFocus={() => aim(p)}
              onKeyDown={(e) => onKey(e, p)}
            >
              {x === 0 && (
                <i className="go-number" aria-hidden="true">
                  {n - y}
                </i>
              )}
              {y === n - 1 && (
                <i className="go-letter" aria-hidden="true">
                  {coordName(n, p)[0]}
                </i>
              )}
              {!!c && (
                <span
                  className={`go-stone ${c === BLACK ? 'is-black' : 'is-white'}${dead.has(p) ? ' is-dead' : ''}${last === p ? ' is-last' : ''}${target === p ? ' is-goal' : ''}`}
                  aria-hidden="true"
                />
              )}
              {choice === p && (
                <span
                  className={
                    'go-draft ' + (side === BLACK ? 'is-black' : 'is-white')
                  }
                  aria-hidden="true"
                />
              )}
              {territory && (!c || dead.has(p)) && owner !== 0 && (
                <span
                  className={
                    'go-terr ' + (owner === BLACK ? 'is-black' : 'is-white')
                  }
                  aria-hidden="true"
                />
              )}
              {territory && dead.has(p) && !owner && (
                <span
                  className={
                    'go-terr ' + (c === BLACK ? 'is-white' : 'is-black')
                  }
                  aria-hidden="true"
                />
              )}
              {Math.abs(weight) >= 0.2 &&
                (!c || (c === BLACK) !== weight > 0) && (
                  <span
                    className={
                      'go-own ' + (weight > 0 ? 'is-black' : 'is-white')
                    }
                    style={{ ['--a' as string]: Math.abs(weight).toFixed(2) }}
                    aria-hidden="true"
                  />
                )}
            </button>
          );
        })}
      </fieldset>
      <div className="go-look">
        {choice >= 0 ? (
          <div className="go-commit">
            <button
              type="button"
              className="kit-primary"
              onClick={() => drop(choice)}
            >
              <Check size={16} />在 {coordName(n, choice)} 落子
            </button>
            <button type="button" onClick={() => prepare(null)}>
              <Undo2 size={15} />
              取消
            </button>
          </div>
        ) : (
          <div aria-live="polite">
            {phase === 'scoring' ? (
              '点整块棋标记死子。再点一次可以撤回。'
            ) : phase === 'over' ? (
              '本局结束'
            ) : area ? (
              <span data-atari={area.libs.size === 1}>
                <b>
                  {coordName(n, inspect)} ·{' '}
                  {cells[inspect] === BLACK ? '黑' : '白'} {area.stones.length}{' '}
                  子
                </b>
                {' / '}
                {area.libs.size} 口气{area.libs.size === 1 ? '，被叫吃' : ''}
              </span>
            ) : last !== undefined ? (
              <span>
                第 {moves.length} 手 · <b>{coordName(n, last)}</b>
                {'　'}点棋子查看气口
              </span>
            ) : region ? (
              '金圈标记目标棋块，蓝点是可选区域。'
            ) : (
              '点交叉点落子，点棋子查看气口。'
            )}
          </div>
        )}
        {phase === 'play' && (
          <label>
            <input
              type="checkbox"
              checked={ask}
              onChange={(e) => {
                prepare(null);
                change(e.target.checked);
              }}
            />
            落子确认
          </label>
        )}
      </div>
    </div>
  );
}
