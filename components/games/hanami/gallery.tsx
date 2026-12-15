'use client';
import { useState } from 'react';
import {
  PATRON_TITLES,
  GIFTS,
  VALUES,
  type HanamiView,
} from '@/lib/games/hanami';
import { useCue } from '../atlas/sound';
import { GiftIcon, GuestPortrait } from './art';

export function GuestNote({ p, v }: { p: number; v?: HanamiView }) {
  const me = v?.you ?? 0;
  const other = me === 0 ? 1 : 0;
  const here = v?.favour[p];
  const tie =
    here === me ? '留在你这边' : here === other ? '留在对方那边' : '留在中间';
  const hidden = v?.mySecret === p && !v.summary;
  return (
    <div className={'hn-note hn-p' + p} aria-live="polite">
      <GuestPortrait p={p} className="hn-portrait" />
      <div>
        <strong>{PATRON_TITLES[p]}</strong>
        <span>
          <GiftIcon g={p} /> {GIFTS[p]} · {VALUES[p]} 分
        </span>
        {v ? (
          <>
            <p>
              {v.summary ? '本轮送礼' : '已亮礼物'}　你 {v.played[me][p]}{' '}
              份，对方 {v.played[other][p]} 份。{hidden ? '你还藏着一份。' : ''}
            </p>
            <p>
              {v.summary ? '彩绸' + tie + '。' : '轮末平手，彩绸' + tie + '。'}
            </p>
          </>
        ) : (
          <p>
            只收{GIFTS[p]}。全副牌中有 {VALUES[p]}{' '}
            份，轮末送得更多的一方赢得这席。打平则彩绸留在原处。
          </p>
        )}
      </div>
    </div>
  );
}

export function TeaHouse() {
  const [index, set] = useState(0);
  const cue = useCue();
  return (
    <section className="hn-intro" aria-label="花街茶楼">
      <div>
        <h3>今夜七位来客</h3>
        <p>
          点画像看宾客喜好。每轮可藏一份、舍两份、赠三份、比两盘。用「赠」或「比」时，对手先挑，剩下的才归你。
        </p>
        <div className="hn-invites">
          {PATRON_TITLES.map((name, i) => (
            <button
              type="button"
              key={name}
              aria-label={name + '的喜好'}
              aria-pressed={index === i}
              onClick={() => {
                cue('flip', i);
                set(i);
              }}
            >
              <GuestPortrait p={i} className="hn-portrait" />
              <span>{name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
        <GuestNote p={index} />
      </div>
      <div className="hn-street" aria-hidden="true" />
    </section>
  );
}
