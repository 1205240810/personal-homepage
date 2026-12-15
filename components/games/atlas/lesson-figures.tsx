import type { ReactNode } from 'react';
import type { GameId } from '@/lib/games/catalog';

// Every miniature is a projection of the example in its question. Fixed
// coordinates and no fragment IDs let both the lobby and the board render it.
type Step = { done: boolean };
const tint = 'var(--practice)',
  ink = 'var(--ink)',
  paper = 'var(--paper)',
  soft = 'var(--ink-soft)';
const gold = '#f3c15f',
  wine = '#b42b43',
  teal = '#137563',
  blue = '#295883';
const sheet = '#fff9e9',
  pencil = '#2b3344';
const seq = (n: number, f: (i: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{f(i)}</g>);
function note(x: number, y: number, s: string | number, size = 13, fill = ink) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontSize={size}
      fontWeight={620}
      fill={fill}
      dy="0.35em"
    >
      {s}
    </text>
  );
}
function box(
  x: number,
  y: number,
  w: number,
  h: number,
  fill = paper,
  r = 5,
  stroke = 'none',
) {
  return (
    <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} />
  );
}
function dot(x: number, y: number, r: number, fill: string, stroke = 'none') {
  return <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} />;
}
function line(d: string, color = tint, w = 2, dash?: string) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dash}
    />
  );
}
function checker(
  cols: number,
  rows: number,
  w: number,
  h: number,
  draw: (i: number, x: number, y: number) => ReactNode,
) {
  return seq(cols * rows, (i) =>
    draw(
      i,
      160 + ((i % cols) - (cols - 1) / 2) * w,
      60 + (Math.floor(i / cols) - (rows - 1) / 2) * h,
    ),
  );
}
function Cards({
  id,
  done,
}: { id: 'holdem-lab' | 'blackjack' | 'stud' } & Step) {
  const deck = {
    'holdem-lab': ['A♥', 'K♥', '9♥', '8♣', '6♥', '3♠', '2♥'],
    blackjack: ['A♠', '6♥', '9♣'],
    stud: ['A♣', 'A♥', '9♠', '9♦', '3♥'],
  }[id];
  const poker = id === 'holdem-lab',
    stud = id === 'stud',
    width = poker ? 36 : 43;
  return (
    <>
      {poker ? (
        <>
          {note(51, 15, '底牌', 12, soft)}
          {note(209, 15, '公共牌', 12, soft)}
        </>
      ) : stud ? (
        note(160, 14, done ? '两对 · A 与 9' : '摊牌', 13, tint)
      ) : (
        <>
          {note(103, 15, '手牌', 12, soft)}
          {note(226, 15, '要牌', 12, soft)}
        </>
      )}
      {deck.map(([v, s], i) => {
        const red = s === '♥' || s === '♦';
        const color = red ? wine : pencil;
        const active = poker ? red : stud ? i < 4 : i === 0;
        const x = poker
          ? 13 + i * 40 + (i > 1 ? 18 : 0)
          : stud
            ? 32 + i * 53
            : 53 + i * 55 + (i === 2 ? 42 : 0);
        return (
          <g
            key={i}
            transform={
              'translate(' + x + ' ' + (done && active ? 25 : 31) + ')'
            }
            opacity={done && !active && poker ? 0.45 : 1}
          >
            {box(0, 3, width, 61, '#0002')}
            {box(0, 0, width, 61, sheet, 5, done && active ? teal : '#cebfa2')}
            {note(width / 2, 16, v, 20, color)}
            {note(width / 2, 42, s, 24, color)}
            {done &&
              stud &&
              active &&
              box(2, 65, width - 4, 4, i < 2 ? teal : wine, 2)}
          </g>
        );
      })}
      {poker && done && note(160, 106, 'A · K · 9 · 6 · 2', 14, tint)}
      {id === 'blackjack' && (
        <>
          {note(182, 60, '+', 22, tint)}
          {note(160, 106, done ? '1 + 6 + 9 = 16' : '11 + 6 + 9 = ?', 14, tint)}
        </>
      )}
    </>
  );
}
function Dice({ done }: Step) {
  return (
    <>
      {[2, 3, 4, 5, 5].map((v, i) => {
        const x = 27 + i * 56,
          recast = done && i === 4;
        return (
          <g
            key={i}
            transform={'translate(' + x + ' ' + (recast ? 22 : 33) + ')'}
          >
            {box(0, 5, 44, 44, recast ? '#9f6a31' : '#b4a181', 10)}
            {box(0, 0, 44, 44, recast ? gold : sheet, 10, '#c9b998')}
            {[0, 8, ...(v >= 4 ? [2, 6] : []), ...(v % 2 ? [4] : [])].map(
              (k) => (
                <circle
                  key={k}
                  cx={11 + 11 * (k % 3)}
                  cy={11 + 11 * Math.floor(k / 3)}
                  r={3.9}
                  fill={v === 4 ? wine : blue}
                />
              ),
            )}
            {done &&
              note(22, 64, recast ? '重掷' : '留', 13, recast ? tint : soft)}
          </g>
        );
      })}
    </>
  );
}
function Sudoku({ done }: Step) {
  return (
    <>
      {note(160, 20, '第 1 行', 12, soft)}
      {seq(9, (i) => {
        const x = 13 + i * 32 + Math.floor(i / 3) * 3;
        const active = i === 5;
        return (
          <>
            {box(x, 39, 30, 42, active ? tint : paper, 3)}
            {note(
              x + 15,
              60,
              active && !done ? '?' : i + 1,
              19,
              active ? paper : ink,
            )}
          </>
        );
      })}
      {line('M14 88h92m7 0h93m7 0h92', tint, 2)}
    </>
  );
}

function Cells({
  id,
  done,
}: { id: 'signal-pulse' | 'life' | 'langton' | 'mech-sweeper' } & Step) {
  const pulse = id === 'signal-pulse',
    mine = id === 'mech-sweeper',
    life = id === 'life';
  const n = pulse || mine ? 3 : 5,
    w = n === 3 ? 33 : 21;
  return (
    <>
      {box(
        160 - (n * w) / 2 - 4,
        60 - (n * w) / 2 - 4,
        n * w + 8,
        n * w + 8,
        pulse ? '#342325' : tint,
        9,
      )}
      {checker(n, n, w, w, (i, x, y) => {
        const on = pulse
          ? [1, 3, 4, 5, 7].includes(i) && !done
          : life
            ? (done ? [7, 12, 17] : [11, 12, 13]).includes(i)
            : false;
        const unknown = mine && (i === 2 || i === 5);
        return (
          <>
            {box(
              x - w / 2 + 1,
              y - w / 2 + 1,
              w - 2,
              w - 2,
              pulse
                ? on
                  ? '#ffd67d'
                  : '#604638'
                : unknown
                  ? '#294771'
                  : paper,
              n === 3 ? 5 : 2,
            )}
            {pulse && (
              <>
                {dot(x, y, 6, on ? '#fff1bf' : '#342325')}
                {i === 4 && done && dot(x, y, 12, 'none', gold)}
              </>
            )}
            {mine &&
              (unknown ? (
                done ? (
                  <>
                    {line('M' + (x - 5) + ' ' + (y + 9) + 'v-18', '#fff')}
                    {box(x - 4, y - 9, 12, 8, gold, 1)}
                  </>
                ) : (
                  note(x, y, '?', 17, sheet)
                )
              ) : i === 4 ? (
                note(x, y, 2, 19, tint)
              ) : (
                dot(x, y, 2, 'var(--line-strong)')
              ))}
            {life && on && dot(x, y, 7, tint)}
            {id === 'langton' &&
              done &&
              i === 12 &&
              box(x - 9, y - 9, 18, 18, '#b34229', 2)}
          </>
        );
      })}
      {id === 'langton' && (
        <g
          transform={
            done ? 'translate(181 60) rotate(90)' : 'translate(160 60)'
          }
        >
          {line('M-6 -5L6 5M6 -5L-6 5M-7 0h14M-4 -9l4 5 4-5', ink, 1.5)}
          {dot(0, -4, 3, ink)}
          {dot(0, 3, 4, ink)}
          <path d="M0 -19l-5 6h10Z" fill={tint} />
        </g>
      )}
      {note(
        261,
        60,
        pulse
          ? done
            ? '全灭'
            : '5 盏'
          : mine
            ? done
              ? '已标记'
              : '未扫开'
            : life
              ? done
                ? '第 1 代'
                : '第 0 代'
              : done
                ? '向右'
                : '规则 R',
        13,
        tint,
      )}
    </>
  );
}
function Buses({ done }: Step) {
  return (
    <>
      {seq(3, (i) => (
        <>
          {note(118 + i * 42, 17, i < 2 ? '0' : '·', 16, tint)}
          {box(99 + i * 42, 31, 38, 76, i < 2 ? 'var(--line)' : paper, 4)}
          {line('M' + (118 + i * 42) + ' 30v73', soft, 1, '3 4')}
        </>
      ))}
      {line('M67 69H230', tint)}
      {dot(63, 69, 13, tint)}
      {note(63, 69, '1', 14, paper)}
      {seq(3, (i) => (
        <>
          {dot(118 + i * 42, 69, 13, done && i === 2 ? tint : paper, tint)}
          {note(
            118 + i * 42,
            69,
            done ? (i === 2 ? '×' : '✓') : '?',
            15,
            done && i === 2 ? paper : tint,
          )}
        </>
      ))}
    </>
  );
}
function Paths({
  id,
  done,
}: { id: 'circuit-repair' | 'laser' | 'hashi' | 'maze' | 'flow' } & Step) {
  if (id === 'hashi')
    return (
      <>
        {line('M56 60H160', tint, 5)}
        {done ? (
          <>{line('M160 54H264 M160 66H264', tint, 4)}</>
        ) : (
          line('M160 60H264', soft, 2, '5 6')
        )}
        {[1, 3, 2].map((n, i) => (
          <g key={i}>
            {dot(56 + i * 104, 63, 23, '#0002')}
            {dot(56 + i * 104, 60, 23, paper, tint)}
            {note(56 + i * 104, 60, n, 22, tint)}
          </g>
        ))}
        {!done && note(212, 43, '?', 15)}
      </>
    );
  if (id === 'maze')
    return (
      <>
        {line(
          'M15 40H153V8H288 M15 79H153V112H288 M194 52H286M194 69H286 M194 52V69',
          ink,
          4,
        )}
        {line('M30 60H173', tint, 3, '5 5')}
        {dot(173, 60, 7, paper, tint)}
        {dot(done ? 173 : 32, 60, 10, tint)}
        {done && note(90, 102, 'Shift + →', 13, tint)}
        {line('M172 44V29H213 M172 76V91H213', tint)}
      </>
    );
  if (id === 'flow')
    return (
      <>
        {checker(4, 4, 27, 27, (_, x, y) =>
          box(x - 12, y - 12, 24, 24, paper, 4),
        )}
        {line(done ? 'M119.5 19.5h27v27h27v-27h27' : 'M119.5 19.5h81', wine, 8)}
        {line('M119.5 46.5v27h81v-27', teal, 8)}
        {line('M119.5 100.5h81', blue, 8)}
        {[wine, teal, blue].map((c, i) => (
          <g key={c}>
            {[119.5, 200.5].map((x) => (
              <g key={x}>
                {dot(x, [19.5, 46.5, 100.5][i], 10, c)}
                {note(x, [19.5, 46.5, 100.5][i], i + 1, 12, 'white')}
              </g>
            ))}
          </g>
        ))}
        {note(258, 60, done ? '16 / 16' : '14 / 16', 13, tint)}
      </>
    );
  const laser = id === 'laser';
  return (
    <>
      {box(57, 8, 206, 104, '#17283e', 9)}
      {seq(4, (i) => line('M' + (97 + i * 42) + ' 9v102', '#29425a', 1))}
      {line('M58 42h204M58 77h204', '#29425a', 1)}
      {laser ? (
        <>
          <path d="M77 70L99 87L77 102Z" fill={gold} />
          {line(done ? 'M99 87H205V34' : 'M99 87H205', '#fc9772', 4)}
          {dot(205, 28, 12, done ? gold : '#203454', gold)}
          {done
            ? line('M190 102L220 72', '#a5ebff', 5)
            : note(205, 86, '?', 23, sheet)}
        </>
      ) : (
        <>
          {line('M117 28H225 M95 48V92', done ? '#95ebcc' : '#b6c7db', 8)}
          {done
            ? line('M118 28Q95 28 95 49', '#95ebcc', 8)
            : note(95, 29, '?', 21, sheet)}
          {dot(95, 92, 12, done ? gold : sheet)}
          {dot(225, 28, 12, done ? gold : sheet)}
        </>
      )}
    </>
  );
}

function Table({
  id,
  done,
}: { id: 'chess' | 'go' | 'gomoku' | 'quoridor' | 'junqi' } & Step) {
  if (id === 'junqi')
    return (
      <>
        {line(
          'M54 26H266M54 60H266M54 94H266M54 26V94M107 26V94M160 26V94M213 26V94M266 26V94M54 60L107 26L160 60L213 26L266 60',
          '#956338',
          3,
        )}
        {checker(5, 3, 53, 34, (i, x, y) => {
          const camp = i === 1 || i === 3,
            hq = i === 11 || i === 13;
          return (
            <>
              {camp
                ? dot(x, y, 14, sheet, '#a5804e')
                : box(
                    x - 21,
                    y - 13,
                    42,
                    26,
                    done && hq ? teal : sheet,
                    4,
                    '#a5804e',
                  )}
              {note(
                x,
                y,
                camp ? '营' : hq ? (done ? '可放' : '本营') : '站',
                13,
                done && hq ? sheet : pencil,
              )}
            </>
          );
        })}
      </>
    );
  if (id === 'chess')
    return (
      <>
        {checker(5, 5, 22, 22, (i, x, y) => (
          <>
            {box(x - 11, y - 11, 22, 22, i % 2 ? '#537d83' : '#eedebe', 0)}
            {done &&
              [1, 3, 5, 9, 15, 19, 21, 23].includes(i) &&
              dot(x, y, 6, '#fff4bc', '#284456')}
          </>
        ))}
        <path
          d="M149 69h22l-3-5q4-12-9-15l-1-4-9 11 1 5 9-4-6 8Z"
          fill={sheet}
          stroke="#263a4c"
          strokeWidth="1.5"
        />
        {dot(156, 54, 1.5, pencil)}
        {done && note(245, 60, '8 格', 16, tint)}
      </>
    );
  if (id === 'quoridor')
    return (
      <>
        {checker(3, 3, 37, 37, (_, x, y) =>
          box(x - 16, y - 16, 32, 32, paper, 4, '#caa877'),
        )}
        {done && line('M160 97C100 96 100 25 160 23', tint, 3, '5 5')}
        {[done ? 23 : 97, 60].map((y, i) => (
          <g key={i}>
            {dot(160, y + 2, 12, '#0003')}
            {dot(160, y, 12, i ? blue : wine)}
            {note(160, y, i ? '他' : '你', 13, sheet)}
          </g>
        ))}
      </>
    );
  const five = id === 'gomoku',
    count = five ? 7 : 5;
  return (
    <>
      {box(five ? 24 : 102, 6, five ? 272 : 116, 108, '#e3be82', 6, '#a97d41')}
      {seq(count, (i) =>
        line(
          'M' + (160 + (i - (count - 1) / 2) * (five ? 38 : 21)) + ' 18V102',
          '#815423',
          1,
        ),
      )}
      {seq(five ? 3 : 5, (i) =>
        line(
          'M' +
            (five ? 40 : 115) +
            ' ' +
            (60 + (i - (five ? 1 : 2)) * (five ? 38 : 21)) +
            'h' +
            (five ? 240 : 90),
          '#815423',
          1,
        ),
      )}
      {checker(
        count,
        five ? 3 : 5,
        five ? 38 : 21,
        five ? 38 : 21,
        (i, x, y) => {
          const black = five
            ? [8, 9, 11, 12].includes(i) || (done && i === 10)
            : [7, 11, 17].includes(i) || (done && i === 13);
          const white = !five && i === 12 && !done;
          const r = five ? 16 : 9;
          if (!black && !white) return null;
          return (
            <>
              {dot(x, y + 2, r, '#381e1c40')}
              {dot(x, y, r, white ? sheet : '#1b2634')}
              {dot(
                x - r * 0.3,
                y - r * 0.35,
                r * 0.24,
                white ? 'white' : '#475769',
              )}
            </>
          );
        },
      )}
      {five && !done && note(160, 60, '?', 18, pencil)}
      {done &&
        (five
          ? line('M84 60H236', '#fff8bb', 2)
          : dot(160, 60, 7, 'none', '#94471a'))}
    </>
  );
}
function Reservoir({ done }: Step) {
  return (
    <>
      {box(66, 28, 188, 79, '#182f42', 4)}
      {box(74, done ? 47 : 59, 172, 41, '#438fd6', 0)}
      {seq(62, (i) =>
        dot(
          79 + ((i * 13) % 163),
          done ? 82 + ((i * 5) % 15) : 10 + ((i * 19) % 38),
          3,
          '#e7b961',
        ),
      )}
      {done
        ? box(74, 31, 172, 16, '#b66532', 2)
        : seq(13, (i) => dot(90 + 11 * i, 14 + ((i * 5) % 28), 4, '#a94b2d'))}
      {line('M68 22V104H252V22', '#788591', 9)}
      {done && (
        <>
          {note(160, 39, '油', 13, sheet)}
          {note(160, 62, '水', 13, sheet)}
          {note(160, 90, '沙', 13, pencil)}
        </>
      )}
    </>
  );
}
function Words({ done }: Step) {
  return (
    <>
      {['机甲 是 你', '墙 是 挡', '旗 是 赢'].map((s, i) => (
        <g key={s}>
          {s.split(' ').map((v, n) => {
            const off = done && v === '挡';
            const x = 99 + n * 61 + (off ? 65 : 0);
            return (
              <g key={n} opacity={off ? 0.84 : 1}>
                {box(
                  x - 26,
                  7 + i * 36,
                  52,
                  32,
                  n === 2 ? [teal, wine, blue][i] : paper,
                  5,
                )}
                {note(x, 23 + i * 36, v, 16, n === 2 ? sheet : ink)}
              </g>
            );
          })}
        </g>
      ))}
      {done && line('M198 59h34l-7-7m7 7-7 7', tint, 3)}
    </>
  );
}
function Clock({ done }: Step) {
  return (
    <>
      {seq(7, (i) => box(22 + i * 40, 37, 36, 46, paper))}
      {line('M40 60H278', soft, 1.5, '4 6')}
      {box(101, 78, 38, 6, done ? teal : '#c39147', 3)}
      {note(120, 94, 'a', 15, tint)}
      {done ? (
        <>
          {box(105, 39, 30, 33, '#4a7788', 7)}
          {note(120, 55, '影', 14, sheet)}
          {dot(40, 59, 15, tint)}
          {note(40, 59, '你', 14, paper)}
        </>
      ) : (
        <>
          {dot(120, 59, 15, tint)}
          {note(120, 59, '你', 14, paper)}
        </>
      )}
      {line(done ? 'M201 83V38H239V83' : 'M202 83V38H238V83Z', tint, 4)}
      {note(220, 21, 'A', 15, tint)}
      {note(279, 60, '出', 15, tint)}
      {done && line('M101 24Q69 -3 38 25l11-1m-11 1 4-10', tint, 3)}
    </>
  );
}

function Workshop({
  id,
  done,
}: { id: 'hanami' | 'bazaar' | 'expedition' | 'glaze' | 'brocade' } & Step) {
  if (id === 'hanami')
    return (
      <>
        {['扇', '茶', '簪'].map((v, i) => {
          const x = 85 + 75 * i,
            y = done && i === 1 ? 29 : 62;
          return (
            <g key={i}>
              {box(x - 27, y - 23, 54, 46, sheet, 6, '#c6a680')}
              {box(x - 22, y - 17, 44, 34, [wine, teal, blue][i], 18)}
              {note(x, y, v, 18, sheet)}
              {note(
                x,
                y + 35,
                done ? (i === 1 ? '对手' : '你') : '赠',
                12,
                tint,
              )}
            </g>
          );
        })}
      </>
    );
  if (id === 'bazaar')
    return (
      <>
        {seq(2, (i) => (
          <g transform={'translate(' + (62 + 118 * i) + ' 29)'}>
            {i === 0 || done ? (
              <>
                <path
                  d="M2 8Q41 37 80 8L66 54Q42 67 15 54Z"
                  fill="#c38123"
                  stroke="#875924"
                  strokeWidth="2"
                />
                <ellipse cx="41" cy="26" rx="30" ry="15" fill={gold} />
                {dot(41, 21, 16, '#ffdb6c', '#945f1b')}
                {note(41, 21, '金', 16, '#86490a')}
                {line('M21 48Q41 56 62 48', '#ffd985', 3)}
              </>
            ) : (
              <>
                {box(0, 0, 80, 61, 'none', 10, soft)}
                {note(40, 30, '?', 25, tint)}
              </>
            )}
          </g>
        ))}
        {note(160, 60, '+', 22, tint)}
      </>
    );
  if (id === 'expedition')
    return (
      <>
        {line('M68 60H250', tint, 3, '4 6')}
        {[2, 5, done ? 7 : '?'].map((n, i) => (
          <g key={i}>
            {box(34 + 94 * i, 22, 64, 78, sheet, 7, '#d8b882')}
            {box(40 + 94 * i, 29, 52, 45, n === '?' ? '#e5d9c3' : blue, 4)}
            {note(66 + i * 94, 51, n, 26, n === '?' ? pencil : sheet)}
            {line(
              'M' + (42 + 94 * i) + ' 92l13-11 7 6 11-8 16 13Z',
              '#926332',
              1.6,
            )}
          </g>
        ))}
      </>
    );
  if (id === 'glaze')
    return (
      <>
        {seq(3, (i) => box(45 + 48 * i, 62, 43, 44, '#c3a377', 7))}
        {seq(4, (i) => {
          const x = done ? (i === 3 ? 247 : 66 + 48 * i) : 84 + i * 50,
            y = done ? 84 : 29;
          return (
            <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
              {box(-19, -19, 38, 38, done && i === 3 ? wine : blue, 5)}
              {line('M0 -15L14 0 0 15 -14 0Z', sheet, 2)}
              {dot(0, 0, 6, gold)}
              {done && i === 3 && line('M-3 -18l6 14-7 3 10 18', sheet, 2)}
            </g>
          );
        })}
        {done && note(247, 43, '碎瓷', 14, tint)}
      </>
    );
  return (
    <>
      {seq(3, (i) => {
        const x = 77 + i * 55;
        return (
          <g opacity={done && i === 2 ? 0.28 : 1}>
            {dot(x, 60, 24, '#8f2b22')}
            {dot(x, 60, 19, wine, '#ffd9a0')}
            {note(x, 60, '朱', 17, sheet)}
          </g>
        );
      })}
      {box(231, 22, 46, 76, '#7b2435', 5)}
      {seq(3, (i) =>
        line('M234 ' + (37 + i * 23) + 'l20 -10 20 10-20 10Z', gold, 1.8),
      )}
      {done && line('M201 45L176 74', tint, 3)}
      {note(132, 102, done ? '支付两枚' : '标价三枚', 13, tint)}
    </>
  );
}

function Figure({ id, done }: { id: GameId } & Step) {
  switch (id) {
    case 'holdem-lab':
    case 'stud':
    case 'blackjack':
      return <Cards id={id} done={done} />;
    case 'yahtzee':
      return <Dice done={done} />;
    case 'sudoku':
      return <Sudoku done={done} />;
    case 'life':
    case 'signal-pulse':
    case 'mech-sweeper':
    case 'langton':
      return <Cells id={id} done={done} />;
    case 'fault-finder':
      return <Buses done={done} />;
    case 'sand':
      return <Reservoir done={done} />;
    case 'laser':
    case 'circuit-repair':
    case 'flow':
    case 'hashi':
    case 'maze':
      return <Paths id={id} done={done} />;
    case 'go':
    case 'gomoku':
    case 'junqi':
    case 'chess':
    case 'quoridor':
      return <Table id={id} done={done} />;
    case 'timeloop':
      return <Clock done={done} />;
    case 'rulewords':
      return <Words done={done} />;
    case 'hanami':
    case 'bazaar':
    case 'glaze':
    case 'brocade':
    case 'expedition':
      return <Workshop id={id} done={done} />;
  }
}
export function Diagram({ id, solved }: { id: GameId; solved: boolean }) {
  return (
    <div className="atlas-diagram" data-example={id} data-solved={solved}>
      <svg aria-hidden="true" viewBox="0 0 320 120" key={String(solved)}>
        <Figure id={id} done={solved} />
      </svg>
    </div>
  );
}
