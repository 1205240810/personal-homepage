import {
  charPiece,
  dims,
  SOURCE_DIR,
  type Level,
  type Placements,
  type Trace,
} from '@/lib/games/laser';

/** Coordinates in puzzle cells. All glows are strokes, including on small
 * touch screens where a blur on every segment is particularly expensive. */
export function OpticalPlate({
  level,
  placed,
  t,
  locked,
}: {
  level: Level;
  placed: Placements;
  t: Trace;
  locked: Set<number>;
}) {
  const { width, height } = dims(level);
  return (
    <svg
      className="laser-svg"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="optic-frame" x1="0" y1="0" x2=".5" y2="1">
          <stop stopColor="#8188ae" />
          <stop offset="1" stopColor="#404571" />
        </linearGradient>
        <linearGradient id="optic-wall" x1="0" x2="1" y2="1">
          <stop stopColor="#565b88" />
          <stop offset="1" stopColor="#35395b" />
        </linearGradient>
        <linearGradient id="optic-glass">
          <stop stopColor="#9be1ff" />
          <stop offset=".42" stopColor="#e8fcff" />
          <stop offset=".6" stopColor="#69c9ff" />
          <stop offset="1" stopColor="#9c92fe" />
        </linearGradient>
        <radialGradient id="optic-lens" cx=".3" cy=".3">
          <stop stopColor="#fff8ef" />
          <stop offset=".23" stopColor="#ffdb9d" />
          <stop offset=".8" stopColor="#fa6a40" />
          <stop offset="1" stopColor="#df2843" />
        </radialGradient>
        <radialGradient id="optic-shine">
          <stop stopColor="#fff4a9" />
          <stop offset=".19" stopColor="#ffb357" />
          <stop offset=".44" stopColor="#ff593953" />
          <stop offset="1" stopColor="#ff845900" />
        </radialGradient>
      </defs>
      {level.grid.map((row, y) =>
        Array.from(row, (c, x) => {
          const i = y * width + x,
            p = placed.get(i) ?? charPiece(c);
          const origin = `translate(${x + 0.5} ${y + 0.5})`;
          if (c === '#')
            return (
              <g key={i} transform={origin}>
                <rect
                  x="-.435"
                  y="-.37"
                  width=".87"
                  height=".87"
                  rx=".09"
                  fill="#151531"
                />
                <rect
                  x="-.435"
                  y="-.445"
                  width=".87"
                  height=".835"
                  rx=".09"
                  fill="url(#optic-wall)"
                  stroke="url(#optic-frame)"
                  strokeWidth=".024"
                />
                <path
                  d="M-.29 .12 .08-.25M-.19 .23 .23-.19M-.05 .29 .3-.06"
                  stroke="#888fb5"
                  strokeWidth=".048"
                  opacity=".62"
                  strokeLinecap="round"
                />
              </g>
            );
          if (c === 'T')
            return (
              <g
                key={i}
                className={
                  t.hit.has(i) ? 'laser-target is-hit' : 'laser-target'
                }
                transform={origin}
              >
                <circle r=".36" cy=".035" fill="#0f122c" />
                <circle
                  r=".325"
                  fill="#242445"
                  stroke={t.hit.has(i) ? '#ffc850' : '#b5bfe9'}
                  strokeWidth=".045"
                />
                <circle
                  r=".24"
                  stroke="#727aaa"
                  fill="#10142d"
                  strokeWidth=".022"
                />
                <path
                  d="M-.13 0 0-.155 .13 0 0 .155Z"
                  fill={t.hit.has(i) ? '#fff9ba' : '#ffd176'}
                />
                {t.hit.has(i) && <circle r=".59" fill="url(#optic-shine)" />}
              </g>
            );
          if (c in SOURCE_DIR)
            return (
              <g
                key={i}
                className="laser-source"
                transform={origin + ' rotate(' + SOURCE_DIR[c] * 90 + ')'}
              >
                <rect
                  x="-.33"
                  y="-.025"
                  width=".66"
                  height=".405"
                  rx=".077"
                  fill="#0b1025"
                />
                <rect
                  x="-.32"
                  y="-.095"
                  width=".64"
                  height=".39"
                  rx=".06"
                  fill="url(#optic-frame)"
                  stroke="#a5acd2"
                  strokeWidth=".018"
                />
                <path
                  d="M-.29 .185H.29M-.29 .085H.29"
                  stroke="#2a3053"
                  strokeWidth=".043"
                />
                <path
                  d="M-.24 -.06 0-.37 .24-.06Z"
                  fill="#ff5970"
                  stroke="#ffa67e"
                  strokeWidth=".034"
                  strokeLinejoin="round"
                />
                <circle r=".14" fill="url(#optic-lens)" />
              </g>
            );
          if (!p)
            return (
              <circle
                key={i}
                transform={origin}
                r=".026"
                fill="#8d9dc2"
                opacity=".36"
              />
            );
          const fixed = !placed.has(i),
            pinned = locked.has(i);
          return (
            <g
              key={i}
              transform={origin}
              className={`laser-piece is-${p.kind}${fixed ? ' is-fixed' : pinned ? ' is-locked' : ' is-mine'}`}
            >
              {p.kind === 'split' ? (
                <g>
                  <rect
                    x="-.35"
                    y="-.35"
                    width=".7"
                    height=".7"
                    rx=".075"
                    fill="#77c2ff31"
                    stroke="#8efbe3"
                    strokeWidth=".024"
                  />
                  <path d="M-.27 .13V-.27H.13Z" fill="#d8fffc36" />
                </g>
              ) : (
                <circle
                  r=".308"
                  fill="#303458"
                  stroke="#77799d"
                  strokeWidth=".014"
                />
              )}
              <g
                className="optic-arm"
                style={{ transform: 'rotate(' + (p.ori ? 45 : -45) + 'deg)' }}
              >
                <rect
                  x="-.445"
                  y="-.074"
                  width=".89"
                  height=".198"
                  rx=".042"
                  fill={fixed ? '#c08331' : '#4566aa'}
                />
                <rect
                  x="-.43"
                  y="-.1"
                  width=".86"
                  height=".15"
                  rx=".039"
                  fill={fixed ? '#ffda84' : 'url(#optic-glass)'}
                  stroke={fixed ? '#fcbc4c' : '#d9faff'}
                  strokeWidth=".022"
                />
              </g>
              {(fixed || pinned) && (
                <g transform="translate(.31 -.3)">
                  <rect
                    rx=".038"
                    x="-.1"
                    y="-.04"
                    width=".2"
                    height=".15"
                    fill="#ffcb67"
                  />
                  <path
                    d="M-.061-.02V-.072a.061 .061 0 1 1 .122 0V-.02"
                    stroke="#ffe08c"
                    fill="none"
                    strokeWidth=".033"
                  />
                  <circle r=".025" cy=".032" fill="#4c330b" />
                </g>
              )}
            </g>
          );
        }),
      )}
      {t.segments.map((s, k) => (
        <g
          key={k}
          transform={'translate(' + (s.x1 + 0.5) + ' ' + (s.y1 + 0.5) + ')'}
          className="laser-beam"
        >
          {[0.235, 0.127, 0.065, 0.024].map((v, i) => (
            <line
              key={v}
              x1={0}
              y1={0}
              x2={s.x2 - s.x1}
              y2={s.y2 - s.y1}
              strokeWidth={v}
              stroke={['#ff226f24', '#ff266074', '#ff486d', '#fff1cd'][i]}
              strokeLinecap="round"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
