'use client';

import { useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { useLocalRecords } from '../kit';
import { useCue } from './sound';
import './study-book.css';

const EMPTY: number[] = [];

/** Local exercises never write to the AI match, ratings or daily saves. */
export function useStudyBook(
  game: string,
  chapters: readonly { name: string }[],
) {
  const n = chapters.length;
  const [saved, write] = useLocalRecords<number[]>(
    'tscjj:' + game + ':study:v1',
    (v) => {
      if (
        !Array.isArray(v) ||
        v.length > n ||
        !v.every((i) => Number.isInteger(i) && i >= 0 && i < n)
      )
        return null;
      return [...new Set<number>(v)];
    },
    EMPTY,
  );
  const [unsaved, keep] = useState<number[]>([]);
  const cue = useCue();
  const done = new Set([...saved, ...unsaved]);
  const [index, set] = useState(() =>
    Math.max(
      0,
      chapters.findIndex((_, i) => !done.has(i)),
    ),
  );
  function solve() {
    if (done.has(index)) return;
    const pending = [...unsaved, index];
    keep(
      write([...new Set([...saved, ...pending])]) === 'saved' ? [] : pending,
    );
  }
  function select(i: number) {
    cue('turn');
    set(i);
  }
  function next() {
    for (let j = 1; j < n; j++) {
      const i = (index + j) % n;
      if (!done.has(i)) {
        select(i);
        return;
      }
    }
    select((index + 1) % n);
  }
  return {
    index,
    solve,
    next,
    done,
    chapters,
    select,
    unsaved: unsaved.length > 0,
  };
}

export function StudyPicker({
  title,
  book,
}: {
  title: string;
  book: ReturnType<typeof useStudyBook>;
}) {
  const { done, index, chapters, select, unsaved } = book;
  return (
    <div className="study-book">
      <label>
        <BookOpenCheck size={17} aria-hidden="true" />
        {title}{' '}
        <select
          aria-label={title + '题目'}
          value={index}
          onChange={(e) => select(Number(e.target.value))}
        >
          {chapters.map(({ name }, i) => (
            <option value={i} key={i}>
              {String(i + 1).padStart(2, '0')}　{name}
              {done.has(i) ? ' ✓' : ''}
            </option>
          ))}
        </select>
      </label>
      <small>
        {done.size === chapters.length ? '已完成全部' : '已完成'} {done.size} /{' '}
        {chapters.length}
        {unsaved ? ' · 仅本次有效' : ''}
      </small>
    </div>
  );
}
