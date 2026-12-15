'use client';
import { useState } from 'react';
import { Check, ChevronRight, Undo2 } from 'lucide-react';
import { CARDS, GEMS, GOLD, GOLD_NAME, bonuses } from '@/lib/games/brocade';
import {
  SAMPLES,
  purse,
  quote,
  readSamples,
  threadList,
} from '@/lib/games/brocade-quotes';
import { useCue } from '../atlas/sound';
import { useLocalRecords } from '../kit';
import { Swatch, MOTIF } from './art';
import { Chip, CardFace } from './table';

const NONE: number[] = [];
const names = [...GEMS.map((g) => g.name), GOLD_NAME];
export function SilkPractice() {
  const [done, save] = useLocalRecords(
    'tscjj:brocade:orders:v1',
    readSamples,
    NONE,
  );
  const [index, choose] = useState(0);
  const [pick, put] = useState<number[]>([]);
  const [grade, mark] = useState<boolean | null>(null);
  const [hint, show] = useState(false);
  const [writeOK, setWrite] = useState(true);
  const cue = useCue();
  const sample = SAMPLES[index];
  const p = purse(sample);
  const bonus = bonuses(p);
  const order = CARDS[sample.card];
  const invoice = quote(p, sample.card);
  const used = names.map((_, g) => pick.filter((x) => x === g).length);
  function go(i: number) {
    choose(i);
    put([]);
    mark(null);
    show(false);
    cue('turn');
  }
  function check() {
    const ok = !!invoice.pay && invoice.pay.every((n, g) => used[g] === n);
    mark(ok);
    cue(ok ? 'win' : 'block');
    if (ok && !done.includes(index))
      setWrite(save([...done, index]) === 'saved');
  }
  const next = SAMPLES.findIndex((_, i) => i !== index && !done.includes(i));
  const missing = invoice.pay?.findIndex((n, g) => used[g] !== n) ?? -1;
  return (
    <div className="bc-intro">
      <div className="bc-swatches">
        <div className="bc-bolt" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((g) => (
            <Swatch key={g} index={g} />
          ))}
        </div>
        <h3>
          试织订单{' '}
          <span>
            {done.length} / {SAMPLES.length}
          </span>
        </h3>
        <div className="bc-orders">
          {SAMPLES.map((s, i) => (
            <button
              key={s.card}
              aria-label={'订单 ' + (i + 1)}
              type="button"
              aria-pressed={index === i}
              onClick={() => go(i)}
            >
              {i + 1}
              {done.includes(i) && <Check size={13} />}
            </button>
          ))}
        </div>
        <p>
          点线轴配齐一件织品的用料。先减去已有折扣，再用手上的同色线，最后才用金线补缺。
        </p>
      </div>
      <div className="bc-order">
        <div className="bc-sample">
          <CardFace id={sample.card} />
          <div>
            <h3>
              {index + 1} · {MOTIF[order.color]}
              <span>{GEMS[order.color].name}折扣 +1</span>
            </h3>
            <p>标价　{threadList(order.cost)}</p>
            <p>已有折扣　{threadList(bonus) || '无'}</p>
          </div>
        </div>
        <div className="bc-stock" aria-label="可用丝线">
          {names.map((name, g) => (
            <button
              type="button"
              key={g}
              disabled={grade === true || used[g] >= p.tokens[g]}
              aria-label={
                '放入' + name + '，剩 ' + (p.tokens[g] - used[g]) + ' 枚'
              }
              onClick={() => {
                put([...pick, g]);
                mark(null);
                cue('chip', g);
              }}
            >
              {g === GOLD ? <Swatch index={5} /> : <Chip g={g} />}
              <span>{name}</span>
              <b>×{p.tokens[g] - used[g]}</b>
            </button>
          ))}
        </div>
        <div className="bc-payment" aria-live="polite">
          <strong>
            {grade ? '交货成功' : grade === false ? '还需调整' : '准备支付'} ·{' '}
            {threadList(used) || '不付线'}
          </strong>
          {grade === false && missing >= 0 && (
            <p>
              {names[missing]}
              {used[missing] > invoice.pay![missing] ? '放多了' : '还不够'}。
              {pick.length
                ? '可用「撤回」取回一枚。'
                : '点线轴补足需要的数量。'}
            </p>
          )}
          {(grade || hint) && <p>{sample.tip}</p>}
          {!writeOK && <p>本次练习进度未能写入浏览器。</p>}
        </div>
        <div className="bc-tools kit-row">
          {grade ? (
            <>
              <button type="button" onClick={() => go(index)}>
                再练一次
              </button>
              <button
                type="button"
                className="kit-primary"
                onClick={() =>
                  go(next < 0 ? (index + 1) % SAMPLES.length : next)
                }
              >
                {next < 0 ? '重新练习' : '下一单'}
                <ChevronRight size={17} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={!pick.length}
                onClick={() => {
                  put(pick.slice(0, -1));
                  cue('undo');
                  mark(null);
                }}
              >
                <Undo2 size={15} />
                撤回
              </button>
              <button
                type="button"
                aria-pressed={hint}
                onClick={() => {
                  show(!hint);
                  cue('hint');
                }}
              >
                提示
              </button>
              <button type="button" className="kit-primary" onClick={check}>
                交货
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
