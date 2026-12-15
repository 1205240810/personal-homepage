import { memo } from 'react';
import type { Color } from '@/lib/games/chess';

export const FOOTWORK: Record<string, string> = {
  p: '兵直进、斜吃，第一步可进两格，走到底线可以升变。',
  n: '马先走两格再拐一格。中途有子也能跳过。',
  b: '象只走斜线，一直留在同一种颜色上。',
  r: '车可以沿横线或竖线移动，不能跳过别的棋子。',
  q: '后可以沿横线、竖线或斜线移动任意格。',
  k: '王每次走一格，不能踏入对方控制的格子。满足条件时可与车易位。',
};

/** Turned ivory and indigo pieces. The set is defined once per table, with
 * a small silhouette for each type. No font fallback or imported sprite. */
function SetForSide({ side, uid }: { side: Color; uid: string }) {
  const ivory = side === 'w';
  const key = uid + side;
  const edge = ivory ? '#493429' : '#091322';
  const shade = ivory ? '#ad8057' : '#071021';
  const silk = ivory ? '#fffae7' : '#576f88';
  const pearl = ivory ? '#fffdf4' : '#718795';
  const detail = ivory ? '#865626' : '#d5ac62';
  const metal = 'url(#' + key + '-band)';
  const stone = 'url(#' + key + '-lathe)';
  const line = 'url(#' + key + '-cap)';
  const foot = (
    <g>
      <path
        d="M15 47 Q14 49 10 52 L9 56 Q9 60 32 60 Q55 60 55 56 L54 52 Q50 49 49 47 Z"
        fill={stone}
      />
      <path
        d="M11 53Q32 57 53 53L54 56Q32 62 10 56Z"
        fill={shade}
        stroke="none"
      />
      <path d="M11 53Q32 57 53 53" stroke={metal} strokeWidth="2.2" />
      <path
        d="M14 49Q32 53 50 49"
        stroke={edge}
        strokeOpacity=".72"
        strokeWidth="1.6"
      />
    </g>
  );
  const column = (
    <path
      fill={stone}
      d="M24 27C24 38 21 42 16 45Q13 49 19 49Q32 51 45 49Q51 49 48 45C43 42 40 38 40 27Z"
    />
  );
  const collar = (
    <g>
      <path
        fill={stone}
        d="M19 26Q32 27 45 26C48 26 48 32 45 32C39 33 25 33 19 32C16 32 16 26 19 26Z"
      />
      <path d="M21 31Q32 33 43 31" stroke={metal} strokeWidth="2.25" />
    </g>
  );
  const pieces = {
    p: (
      <g transform="translate(4.2 7) scale(.87)">
        {foot}
        {column}
        <path fill={stone} d="M18 30Q32 27 46 30L46 35Q32 38 18 35Z" />
        <path d="M21 34Q32 36 43 34" stroke={metal} strokeWidth="2.6" />
        <circle cx="32" cy="21.5" r="11.8" fill={line} />
        <path d="M24 21Q25 15 30 15" stroke={pearl} strokeWidth="2.5" />
      </g>
    ),
    r: (
      <g>
        {foot}
        <path
          d="M16 47 C22 40 20 26 20 20H44C44 26 42 40 48 47Q32 51 16 47Z"
          fill={stone}
        />
        <path
          d="M14 10H22V16H28V10H36V16H42V10H50L49 23L44 27Q32 29 20 27L15 23Z"
          fill={stone}
        />
        <path d="M17 22H47" stroke={edge} strokeWidth="1.8" />
        <path d="M20 26Q32 28 44 26" stroke={metal} strokeWidth="2.6" />
        <path d="M30 39V33Q32 29 34 33V39Z" fill={edge} stroke="none" />
      </g>
    ),
    n: (
      <g>
        {foot}
        <path
          d="M17 48Q17 42 25 36L31 29L26 29L19 35Q16 38 12 34L9 30L19 17L25 13L25 6L33 11Q46 11 51 26L50 29L54 34L51 36L53 42L49 48Q32 51 17 48Z"
          fill={stone}
        />
        <path
          d="M34 14Q48 20 44 43L50 43C45 34 53 22 34 14Z"
          fill={shade}
          stroke="none"
        />
        <path
          d="M32 27Q34 33 27 39Q24 42 24 45"
          fill="none"
          stroke={edge}
          strokeWidth="1.8"
        />
        <path
          d="M17 20L25 26L15 32M27 13L36 21"
          stroke={metal}
          strokeWidth="2.6"
          fill="none"
        />
        <path
          d="M35 14Q44 17 47 27"
          fill="none"
          stroke={pearl}
          strokeWidth="1.8"
        />
        <path
          d="M22 19L27 18L25 21Z"
          fill={ivory ? edge : detail}
          stroke="none"
        />
        <circle cx="14" cy="30" r="1.6" fill={edge} stroke="none" />
        <path d="M20 45Q36 48 47 45" stroke={metal} strokeWidth="2.4" />
      </g>
    ),
    b: (
      <g>
        {foot}
        {column}
        <path
          d="M31 8Q21 15 21 21Q21 30 32 30Q43 30 43 21Q43 15 33 8Z"
          fill={line}
        />
        <path
          d="M37 14L30 22"
          stroke={ivory ? edge : detail}
          strokeWidth="3.2"
        />
        <circle cx="32" cy="7.7" r="3.4" fill={metal} />
        {collar}
      </g>
    ),
    q: (
      <g>
        {foot}
        {column}
        <path
          d="M20 29L11 13L22 20L21 10L29 18L32 6L36 18L43 10L42 20L53 13L44 29Z"
          fill={stone}
        />
        {[
          [11, 13],
          [21, 10],
          [32, 6],
          [43, 10],
          [53, 13],
        ].map(([x, y]) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r="3.2"
            fill={metal}
            strokeWidth="1.8"
          />
        ))}
        <path
          d="M32 17L35.6 22L32 26L28.4 22Z"
          fill={metal}
          stroke={edge}
          strokeWidth="1.4"
        />
        {collar}
      </g>
    ),
    k: (
      <g>
        {foot}
        {column}
        <path
          d="M29 4H35V9H40V14H35V19H29V14H24V9H29Z"
          fill={metal}
          strokeWidth="2"
        />
        <path
          d="M20 30Q10 24 16 18Q22 13 32 21Q42 13 48 18Q54 24 44 30Z"
          fill={stone}
        />
        <path d="M32 21V27" stroke={detail} strokeWidth="2.2" />
        {collar}
      </g>
    ),
  };
  return (
    <>
      <linearGradient id={key + '-lathe'}>
        <stop stopColor={ivory ? '#ddbf85' : '#23334a'} />
        <stop offset=".24" stopColor={silk} />
        <stop offset=".42" stopColor={ivory ? '#fff6d7' : '#2f455e'} />
        <stop offset=".8" stopColor={shade} />
        <stop offset="1" stopColor={ivory ? '#e6c58e' : '#26364b'} />
      </linearGradient>
      <linearGradient id={key + '-band'}>
        <stop stopColor="#8e5515" />
        <stop offset=".35" stopColor="#ffe39c" />
        <stop offset=".74" stopColor="#ce8b37" />
        <stop offset="1" stopColor="#ac691d" />
      </linearGradient>
      <radialGradient id={key + '-cap'} cx=".32" cy=".26" r=".74">
        <stop stopColor={pearl} />
        <stop offset=".43" stopColor={ivory ? '#fff5d6' : '#314863'} />
        <stop offset="1" stopColor={shade} />
      </radialGradient>
      {Object.entries(pieces).map(([t, piece]) => (
        <g
          key={t}
          id={key + t}
          stroke={edge}
          strokeWidth="2.35"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {piece}
        </g>
      ))}
    </>
  );
}

export const ChessSet = memo(function ChessSet({ uid }: { uid: string }) {
  return (
    <svg className="chess-templates" width="0" height="0" aria-hidden="true">
      <defs>
        <SetForSide uid={uid} side="w" />
        <SetForSide uid={uid} side="b" />
      </defs>
    </svg>
  );
});
export const Figure = memo(function Figure({
  uid,
  type,
  color,
}: {
  uid: string;
  type: string;
  color: Color;
}) {
  return (
    <svg
      className={'chess-piece is-' + color}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <use href={'#' + uid + color + type} />
    </svg>
  );
});
