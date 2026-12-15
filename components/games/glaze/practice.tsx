'use client';
import { useState } from 'react';
import { Check, RotateCcw, ChevronRight } from 'lucide-react';
import { COLORS } from '@/lib/games/glaze';
import { KILN, kilnBoard, layOut, readKiln } from '@/lib/games/glaze-studies';
import { useCue } from '../atlas/sound';
import { useLocalRecords } from '../kit';
import { BoardView, Tile } from './table';

const EMPTY: string[] = [];
const notes = [
  '一层放满就能在轮末贴一块。没满的层留到下一轮。',
  '拿来的同色砖必须放在同一层。正好填满就不会有多余的碎瓷。',
  '已经放满的层也会计分。让本轮再多贴一块砖。',
  '竖着相连也有分。先看照壁上同一列的邻砖。',
  '把单块接到一串已有的砖上，一次就能连成四块。',
  '按料架从上往下贴。先贴的那块有可能让下一层得分更多。',
  '第 5 层已经有 3 块同色砖。补满后，照壁上只贴 1 块。',
  '横竖都有相邻的砖时，两条线各算一次，交点也算两次。',
  '有时摔碎一块，也比保住所有砖得分更高。',
  '有两层已经满了。把新砖接在横竖交汇处试试。',
  '比较两种放法的连片收益，再减去多出的碎瓷。',
  '第一层和第三层先贴。等贴到第四层时，照壁已经不同了。',
];

export function KilnPractice() {
  const [done, save] = useLocalRecords('tscjj:glaze:kiln:v1', readKiln, EMPTY);
  const [index, set] = useState(0);
  const [hint, show] = useState(false);
  const [line, move] = useState<number | null>(null);
  const [saved, report] = useState(true);
  const caseInfo = KILN[index];
  const stage = kilnBoard(caseInfo);
  const result = line === null ? null : layOut(stage, caseInfo, line);
  const solved = result?.delta === caseInfo.target;
  const cue = useCue();
  function go(i: number) {
    set(i);
    show(false);
    move(null);
    cue('turn');
  }
  function take(n: number) {
    const after = layOut(stage, caseInfo, n);
    if (!after) return;
    move(n);
    const pass = after.delta === caseInfo.target;
    cue(pass ? 'win' : 'place');
    if (pass && !done.includes(caseInfo.name)) {
      report(save([...done, caseInfo.name]) === 'saved');
    }
  }
  const next = KILN.findIndex((k, i) => i !== index && !done.includes(k.name));
  return (
    <div className="gz-lesson">
      <div className="gz-craft">
        <div className="gz-scape" aria-hidden="true" />
        <div className="gz-studies">
          <h3>
            收窑练习{' '}
            <span>
              {done.length} / {KILN.length}
            </span>
          </h3>
          <div>
            {KILN.map((s, i) => (
              <button
                key={s.name}
                type="button"
                aria-pressed={i === index}
                aria-label={'第 ' + (i + 1) + ' 题 ' + s.name}
                onClick={() => go(i)}
              >
                {i + 1}
                {done.includes(s.name) && <Check size={12} />}
              </button>
            ))}
          </div>
        </div>
        <p>
          本轮只剩这批砖，开窑令已被取走。选一层放好，再按从上往下的顺序结算。右侧亮框是对应的照壁位置。
        </p>
      </div>
      <div className="gz-counter">
        <header>
          <h3>
            {index + 1} · {caseInfo.name}
          </h3>
          <span>
            <Tile c={caseInfo.color} /> {COLORS[caseInfo.color].name} ×{' '}
            {caseInfo.count}
          </span>
          <strong>目标 +{caseInfo.target} 分</strong>
        </header>
        <BoardView
          name="练习"
          b={result ? result.board : stage}
          batch={result ? null : caseInfo}
          me
          onLine={result ? undefined : take}
          placed={result?.gains.map((g) => [g.row, g.col])}
        />
        <div className="gz-receipt" aria-live="polite">
          {!result ? (
            <p>点亮起的料架，试着拿到本轮最高分。</p>
          ) : (
            <>
              <strong>
                {solved ? '通过' : '再试一次'} · 本轮{' '}
                {result.delta > 0 ? '+' : ''}
                {result.delta} 分
              </strong>
              <p>
                {result.gains
                  .map((g) => '第 ' + (g.row + 1) + ' 层 +' + g.points)
                  .join('，') || '没有满层'}
                ，碎瓷 {result.broken} 块
                {result.penalty ? '（' + result.penalty + ' 分）' : ''}。
                {stage.score +
                  result.gains.reduce((n, g) => n + g.points, 0) +
                  result.penalty <
                0
                  ? '总分最低为 0。'
                  : ''}
              </p>
            </>
          )}
          {(hint || solved) && <p>{notes[index]}</p>}
          {!saved && <p>浏览器未能保存练习记录。</p>}
        </div>
        <div className="kit-row">
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              cue('reset');
              move(null);
            }}
          >
            <RotateCcw size={16} />
            重试
          </button>
          {!solved && (
            <button
              type="button"
              aria-pressed={hint}
              onClick={() => {
                cue('hint');
                show(!hint);
              }}
            >
              提示
            </button>
          )}
          <button
            className={solved ? 'kit-primary' : ''}
            type="button"
            onClick={() =>
              go(solved && next >= 0 ? next : (index + 1) % KILN.length)
            }
          >
            {solved ? '下一题' : '跳过'}
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
