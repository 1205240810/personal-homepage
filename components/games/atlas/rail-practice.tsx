'use client';

import { useMemo, useState } from 'react';
import { cellName, KIND_NAME, ENG } from '@/lib/games/junqi';
import {
  JOURNEYS,
  ride,
  shortest,
  type Journey,
} from '@/lib/games/junqi-journeys';
import { JunqiBoard } from '../junqi-board';
import { useCue } from './sound';
import { StudyPicker, useStudyBook } from './study-book';

export function RailPractice() {
  const book = useStudyBook('junqi', JOURNEYS);
  return <Trip key={book.index} trip={JOURNEYS[book.index]} book={book} />;
}
function Trip({
  trip,
  book,
}: {
  trip: Journey;
  book: ReturnType<typeof useStudyBook>;
}) {
  const [stops, travel] = useState<number[]>([]);
  const [help, show] = useState(false);
  const cue = useCue();
  const current = stops.at(-1) ?? trip.from;
  const view = useMemo(() => ride(trip, stops), [trip, stops]);
  const path = useMemo(() => shortest(trip, current), [trip, current]);
  const left = trip.par - stops.length;
  const won = current === trip.goal;
  const stuck = !won && (!path || path.length > left);
  const hint = useMemo(
    () =>
      help && path?.length && !stuck ? { from: current, to: path[0] } : null,
    [help, path, current, stuck],
  );
  function move(to: number) {
    travel([...stops, to]);
    show(false);
    if (to === trip.goal) {
      book.solve();
      cue('win');
    }
  }
  return (
    <section className="jq-layout jq-course" aria-label="走法练习">
      <div className="jq-top">
        <StudyPicker title="走法练习" book={book} />
        <h3>
          {KIND_NAME[trip.kind]} · {trip.par} 步到{cellName(trip.goal)}
        </h3>
        <p>
          先点棋子，再点亮起的格子，抵达「终」。带叉的站不能通过。
          {trip.kind === ENG
            ? '工兵在相连的铁路上可以连续拐弯。'
            : '铁路可以一直走，转弯要另用一步。'}
        </p>
        <div className="jq-travel">
          <output>
            {won
              ? '到站了 · ' + trip.par + ' 步'
              : stuck
                ? left
                  ? '这条路会超步，请撤回'
                  : '步数用完了，试试别的路'
                : '还余 ' + left + ' 步'}
          </output>
          <div className="kit-row">
            {won && (
              <button type="button" className="kit-primary" onClick={book.next}>
                下一题
              </button>
            )}
            <button
              type="button"
              disabled={!stops.length}
              onClick={() => {
                cue('undo');
                travel(stops.slice(0, -1));
                show(false);
              }}
            >
              撤回
            </button>
            {!won && !stuck ? (
              <button
                type="button"
                aria-pressed={help}
                onClick={() => show(!help)}
              >
                {help ? '收起提示' : '提示一步'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  cue('reset');
                  travel([]);
                  show(false);
                }}
              >
                重走
              </button>
            )}
          </div>
        </div>
        {hint && (
          <p className="jq-tip">下一站可以去{cellName(hint.to)}，看虚线框。</p>
        )}
      </div>
      <div className="jq-stage">
        <JunqiBoard
          view={view}
          viewer={0}
          live={!won && !stuck}
          onMove={({ to }) => move(to)}
          journey={{ current, goal: trip.goal, closed: trip.closed }}
          hint={hint}
          label="走法练习棋盘"
        />
      </div>
      <div className="jq-bottom">
        <p className="jq-tip">
          {won || help || stuck
            ? trip.tip
            : '单线每次只走一格。斜着走要有行营相连，走进大本营就不能再出来。'}
        </p>
        <ol className="jq-itinerary" aria-label="走过的车站">
          {[trip.from, ...stops].map((i, t) => (
            <li key={t} aria-current={t === stops.length ? 'step' : undefined}>
              {cellName(i)}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
