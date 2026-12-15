'use client';

import { useState } from 'react';
import { Milestone, ArrowRight, Check } from 'lucide-react';
import {
  readTrackRecords,
  recordStop,
  TRACKS,
  type TrackId,
  type TrackRecords,
} from '@/lib/games/tracks';
import { useLocalRecords } from '../kit';
import './track.css';

const EMPTY: TrackRecords = {};
export function useTrack(id: TrackId) {
  const [records, save] = useLocalRecords(
    'tscjj:arcade:track:v1:' + id,
    readTrackRecords,
    EMPTY,
  );
  const [note, setNote] = useState('');
  function finish(index: number | undefined, seconds: number) {
    if (index === undefined) return;
    const stop = TRACKS[id].stops[index];
    if (!stop) return;
    const next = recordStop(records, stop.seed, seconds);
    const stored = save(next);
    setNote(stored === 'unavailable' ? '浏览器暂时无法保存这次挑战。' : '');
  }
  return { records, finish, note };
}
export function TrackPicker({
  id,
  active,
  start,
  progress,
}: {
  id: TrackId;
  active?: number;
  start: (index: number) => void;
  progress: ReturnType<typeof useTrack>;
}) {
  const { title, stops } = TRACKS[id],
    { records, note } = progress;
  const current = active !== undefined ? stops[active] : undefined;
  const done = stops.filter((s) => records[s.seed] !== undefined).length;
  const next = stops.findIndex((s) => records[s.seed] === undefined);
  const go = active === undefined ? next : active + 1;
  return (
    <div className="atlas-track-picker">
      <label>
        <Milestone size={16} aria-hidden="true" />
        <select
          aria-label={title + '，固定挑战'}
          value={active ?? ''}
          onChange={(e) => {
            if (e.target.value !== '') start(Number(e.target.value));
          }}
        >
          <option value="" disabled>
            {title} · {done}/{stops.length}
          </option>
          {stops.map((s, i) => (
            <option key={s.seed} value={i}>
              {i + 1} · {s.name}
              {records[s.seed] !== undefined
                ? ' ✓ ' + records[s.seed] + ' 秒'
                : ''}
            </option>
          ))}
        </select>
      </label>
      {current && (
        <span>
          {records[current.seed] !== undefined ? (
            <>
              <Check size={14} aria-hidden="true" />
              最佳 {records[current.seed]} 秒
            </>
          ) : id === 'mech-sweeper' ? (
            '从扫描起点出发，可全程推理'
          ) : (
            '固定挑战'
          )}{' '}
          · {done}/{stops.length}
        </span>
      )}
      {go >= 0 &&
        go < stops.length &&
        (!current || records[current.seed] !== undefined) && (
          <button type="button" onClick={() => start(go)}>
            {current ? '下一题' : done ? '继续闯关' : '开始闯关'}
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}
      {note && <small>{note}</small>}
    </div>
  );
}
