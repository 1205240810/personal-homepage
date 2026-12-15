'use client';
import { useState } from 'react';
import { Check } from 'lucide-react';
import {
  cardLabel,
  GOODS,
  CAMEL,
  type Good,
  type Card,
  type BazaarState,
} from '@/lib/games/bazaar';
import {
  billStock,
  trade,
  receipt,
  stall,
  BILLS,
  type Bill,
} from '@/lib/games/bazaar-bills';
import { StudyPicker, useStudyBook } from '../atlas/study-book';
import { useCue } from '../atlas/sound';
import { WareArt, PriceStrip } from './art';

export function MarketPractice() {
  const book = useStudyBook('bazaar', BILLS);
  return (
    <section aria-label="行商账单" className="bz-bills">
      <StudyPicker title="行商账单" book={book} />
      <Invoice
        key={book.index}
        bill={BILLS[book.index]}
        solve={book.solve}
        next={book.next}
      />
    </section>
  );
}

function Crates({
  label,
  cards,
  picked,
  limit,
  onPick,
}: {
  label: string;
  cards: Card[];
  picked: number[];
  limit: number;
  onPick: (indices: number[]) => void;
}) {
  const cue = useCue();
  return (
    <div className="bz-crates">
      <h4>
        {label}{' '}
        <small>
          {picked.length} / {limit}
        </small>
      </h4>
      <div>
        {cards.map((c, i) => {
          const on = picked.includes(i);
          return (
            <button
              key={i}
              type="button"
              aria-pressed={on}
              disabled={label === '换入' && c === CAMEL}
              aria-label={label + cardLabel(c) + '，第 ' + (i + 1) + ' 张'}
              onClick={() => {
                if (on) {
                  cue('undo');
                  onPick(picked.filter((j) => j !== i));
                  return;
                }
                cue('lift', c);
                onPick([...picked.slice(1 - limit), i]);
              }}
            >
              <WareArt c={c} />
              <b>{cardLabel(c)}</b>
              {on && <Check size={18} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
function Invoice({
  bill,
  solve,
  next,
}: {
  bill: Bill;
  solve: () => void;
  next: () => void;
}) {
  const [take, grab] = useState<number[]>([]);
  const [give, offer] = useState<number[]>([]);
  const [exchanged, swap] = useState<BazaarState | null>(null);
  const [chosen, pick] = useState<Good | null>(null);
  const [qty, sell] = useState(0);
  const [hint, show] = useState(false);
  const [checked, mark] = useState(false);
  const cue = useCue();
  const state = exchanged ?? stall(bill);
  const hand = state.hands[0];
  const exchange = bill.swap > 0 && !exchanged;
  let preview: BazaarState | undefined,
    error = '';
  if (exchange) {
    try {
      preview = trade(bill, take, give);
    } catch (e) {
      error = e instanceof Error ? e.message : '换货无效';
    }
  }
  const prices = chosen === null ? null : receipt(state, chosen, qty);
  const success = checked && prices?.total === bill.target;
  function onPick(g: Good, n: number) {
    cue('chip', n);
    pick(g);
    sell(n);
    mark(false);
  }
  return (
    <>
      <div className="bz-bill-top">
        <h3>一次卖货，保底 {bill.target} 两</h3>
        <p>
          {exchange
            ? '先换 ' +
              bill.swap +
              ' 件，再卖一种货。换入换出不能同种，骆驼只能换出，手里最多 7 件。题内价格固定。'
            : bill.swap
              ? '换货完成。'
              : '从现有货物中选一种。'}
          三、四、五件及以上的暗赏分别按最低 1、4、8 两计。
        </p>
      </div>
      {exchange ? (
        <div className="bz-repack">
          <div className="bz-wholesale" aria-label="公开牌价">
            {[...new Set([...hand, ...bill.market])].map((c) =>
              c === CAMEL ? null : (
                <span key={c}>
                  <b>{cardLabel(c)}</b> {state.tokens[c].join(' · ')}
                </span>
              ),
            )}
          </div>
          <Crates
            label="换入"
            cards={bill.market}
            picked={take}
            limit={bill.swap}
            onPick={grab}
          />
          <Crates
            label="换出"
            cards={billStock(bill)}
            picked={give}
            limit={bill.swap}
            onPick={offer}
          />
          <div className="bz-approval">
            <output>
              {preview
                ? '换好后有 ' +
                  preview.hands[0].map(cardLabel).join('、') +
                  '。'
                : error}
            </output>
            <div className="kit-row">
              <button
                type="button"
                className="kit-primary"
                disabled={!preview}
                onClick={() => {
                  if (preview) {
                    cue('deal');
                    swap(preview);
                  }
                }}
              >
                确认换货
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="bz-lots">
            {[...new Set(hand)].map((g) => {
              const have = hand.filter((c) => c === g).length;
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={chosen === g}
                  disabled={have < GOODS[g].min || success}
                  onClick={() => onPick(g, have)}
                >
                  <WareArt c={g} />
                  <b>
                    {cardLabel(g)} × {have}
                  </b>
                  <small>
                    {have < GOODS[g].min
                      ? '至少两件'
                      : '首枚 ' + state.tokens[g][0] + ' 两'}
                  </small>
                </button>
              );
            })}
          </div>
          {chosen !== null && prices ? (
            <div className="bz-line-item">
              <PriceStrip good={chosen} list={state.tokens[chosen]} />
              <div className="bz-count">
                {Array.from(
                  { length: hand.filter((c) => c === chosen).length },
                  (_, i) => i + 1,
                )
                  .slice(GOODS[chosen].min - 1)
                  .map((n) => (
                    <button
                      type="button"
                      key={n}
                      disabled={success}
                      aria-pressed={qty === n}
                      onClick={() => onPick(chosen, n)}
                    >
                      {n} 件
                    </button>
                  ))}
              </div>
              <output>
                {prices.tokens.join(' + ')}
                {prices.min > 0
                  ? ' ＋ 暗赏 ' + prices.min + ' 至 ' + prices.max + ' 两'
                  : ''}
                {checked && (
                  <strong>
                    {success ? '　已达标' : '　未达标'} · 保底 {prices.total} 两
                    {!success
                      ? '，还差 ' + (bill.target - prices.total) + ' 两'
                      : ''}
                  </strong>
                )}
              </output>
            </div>
          ) : (
            <p>选择货物，再点本次要卖的件数。灰色的货还不到起售数量。</p>
          )}
        </>
      )}
      <div className="kit-row">
        {success ? (
          <button type="button" className="kit-primary" onClick={next}>
            下一题
          </button>
        ) : (
          !exchange && (
            <button
              type="button"
              className="kit-primary"
              disabled={!prices || checked}
              onClick={() => {
                mark(true);
                if (prices?.total === bill.target) {
                  solve();
                  cue('win');
                } else cue('block');
              }}
            >
              核对账单
            </button>
          )
        )}
        {exchanged && (
          <button
            type="button"
            onClick={() => {
              cue('undo');
              swap(null);
              pick(null);
              sell(0);
              mark(false);
            }}
          >
            重选换货
          </button>
        )}
        {!success && (
          <button
            type="button"
            aria-pressed={hint}
            onClick={() => {
              show(!hint);
              cue('hint');
            }}
          >
            {hint ? '收起提示' : '给点提示'}
          </button>
        )}
      </div>
      {(hint || success) && <p className="bz-memo">{bill.hint}</p>}
    </>
  );
}
