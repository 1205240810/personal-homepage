import { memo, useId } from 'react';
/** Scenic layer behind empty pixels. It never intercepts a paint stroke. */
export const SandSky = memo(function SandSky({ night }: { night: boolean }) {
  const uid = useId().replaceAll(':', '');
  const rid = uid + '-mist';
  const halo = uid + '-halo';
  const haze = night ? '#5377ae' : '#ffce80';
  return (
    <svg
      viewBox="0 0 480 320"
      className="sand-sky"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={rid} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={night ? '#10203e' : '#5594b6'} />
          <stop offset=".38" stopColor={night ? '#334a73' : '#87c2d3'} />
          <stop offset=".74" stopColor={night ? '#74628c' : '#ffda9a'} />
          <stop offset="1" stopColor={night ? '#3d4d79' : '#f2ae7b'} />
        </linearGradient>
        <radialGradient id={halo}>
          <stop stopColor={night ? '#c8ebff' : '#fff8ca'} stopOpacity=".7" />
          <stop offset=".44" stopColor={haze} stopOpacity=".27" />
          <stop offset="1" stopColor={haze} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="480" height="320" fill={'url(#' + rid + ')'} />
      <circle cx="232" cy="94" r="108" fill={'url(#' + halo + ')'} />
      <circle cx="232" cy="94" r="28" fill={night ? '#d3eafa' : '#fff8d6'} />
      {night && (
        <g fill="#fef6de">
          {Array.from({ length: 55 }, (_, i) => (
            <circle
              key={i}
              cx={((i * 11 + 7) * 83) % 480}
              cy={((i * i + 11) * 23) % 146}
              r={0.46 + (i % 4) * 0.19}
              opacity={0.25 + (i % 5) * 0.15}
            />
          ))}
        </g>
      )}
      <g
        fill={night ? '#8893ba' : '#fffbea'}
        opacity={night ? 0.34 : 0.71}
        className="sky-clouds"
      >
        <path d="M-3 37h24v-5h24v-4h8v-5h14v-3h19v5h8v8h16v4h20v5h-133zM27 46h45v2H27zM290 60h17v-4h21v-7h9v-4h14v-4h22v4h13v6h10v5h32v3h30v5H290zM360 68h76v2h-76z" />
        <path
          d="M146 99h33v-4h44v5h26v3H146zM16 114h33v-4h26v3h24v4H16z"
          opacity=".6"
        />
      </g>
      <g fill={night ? '#776f9c' : '#d4c2ae'} opacity=".76">
        <path d="M0 159l47-21 12 2 34-16 39 17 20-2 25 17 45-39 14 7 18-13 40 26 9-3 38 16 40-41 13 7 22-10 64 28v186H0z" />
      </g>
      <path
        d="M0 146l38-12 43 25 23-4 30 23 55 3 44-27 44-5 30 13 75-12 30-19 28 12 40-21v198H0z"
        fill={night ? '#5b5485' : '#9ca7ad'}
        opacity=".6"
      />
      <path
        d="M0 174q80-24 134 13l67 28 49-18 52 12 74-26 56 3 48-35v169H0z"
        fill={night ? '#344779' : '#7194a0'}
        opacity=".76"
      />
      <path
        d="M0 231l63-27 65 34 36-8 54 32 47 8 70-32 46-16 49 18 50-31v111H0z"
        fill={night ? '#28385d' : '#4e7786'}
        opacity=".8"
      />
      <g
        fill="none"
        stroke={night ? '#a8c6df' : '#5c747b'}
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <path d="M291 37l6 3 6-4M272 46l4 3 5-4M305 47l4 2 5-3" />
      </g>
    </svg>
  );
});
