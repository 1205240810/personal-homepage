// The map is printed on the board. All three track crossings must stay
// unobstructed at x = 50, 250 and 450, including when the seats flip.
export function AlpineCrossing() {
  return (
    <svg
      x="12"
      y="344"
      width="476"
      height="68"
      viewBox="12 0 476 68"
      aria-hidden="true"
      className="jq-alpine"
    >
      <defs>
        <linearGradient id="jq-dawn" x2="0" y2="1">
          <stop stopColor="var(--jq-sky)" />
          <stop offset="1" stopColor="var(--jq-haze)" />
        </linearGradient>
        <path
          id="jq-pine"
          d="M0 0 -5 12 -2 11 -8 20 -3 19 -10 30 H-1 V34 H1 V30 H10 L3 19 8 20 2 11 5 12Z"
        />
      </defs>
      <rect x="0" width="500" height="68" fill="url(#jq-dawn)" />
      <circle cx="371" cy="19" r="12" fill="#fff2c0" />
      <path
        fill="#fffdf0"
        opacity=".6"
        d="M66 16h50l-13-3-3-3-6 3-14 1zm190 0h56l-8-2-16-1-3 2zm88 9h67l-18-2-5-3-10 3z"
      />
      <path
        fill="var(--jq-far)"
        d="M0 36l64-15 30 5 51-22 48 27 46-8 21 4 56-25 38 24 9-2 32 12 56-12 49 14v32H0Z"
      />
      <path
        fill="#fffbee"
        d="m108 20 37-16 38 21-19-5-4 3-16-14-10 10-4-4zm178-4 30-14 30 19-17-6 4 8-17-15-9 18-3-13-9 7 3-7Z"
      />
      <path
        fill="var(--jq-mid)"
        d="M0 43l90-16 52 18 67-14 57 10 41-6 52 4 79-23 62 14v42H0Z"
      />
      <path fill="var(--jq-lake)" d="M0 42q125 2 252-1t248 3v28H0Z" />
      <path
        fill="#fff"
        opacity=".58"
        d="M164 46h50l-18 1zm156 4h60l-27 1zm-21-6h80l-42 1zM92 48h43l-35 1zm26 10h36l-7 1z"
      />
      <path
        fill="var(--jq-fir)"
        d="M0 28l95 26 71 14 42-14 50-6 84 20 81-19 77-17v39H0Z"
      />
      {[
        18, 32, 69, 85, 96, 106, 136, 181, 197, 208, 224, 275, 286, 307, 328,
        373, 388, 404, 415, 424, 469, 485,
      ].map((x, i) => (
        <use
          key={x}
          href="#jq-pine"
          fill="var(--jq-fir)"
          transform={
            'translate(' +
            x +
            ' ' +
            (33 + ((i * 23) % 20)) +
            ') scale(' +
            (0.48 + ((i * 89) % 66) / 100) +
            ')'
          }
        />
      ))}
      {[50, 250, 450].map((x) => (
        <g key={x} transform={'translate(' + x + ')'}>
          <path
            d="M-13 0v68M13 0v68M-11 0l22 34-22 34M11 0l-22 34 22 34"
            fill="none"
            stroke="#6d4231"
            strokeWidth="3"
          />
          <path
            d="M-11 0v68M11 0v68"
            fill="none"
            stroke="#f6b865"
            strokeWidth="2"
          />
          <path d="M0 0v68" stroke="#70402d" strokeWidth="16" />
        </g>
      ))}
    </svg>
  );
}

export function Refuge({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} className="jq-camp">
      <circle r="24" />
      <circle r="19" className="inner" />
      <path d="M-13 10 0-12 13 10H4L0 1-4 10Z" fill="var(--jq-ink)" />
      <path d="m0-12 5-3-2 5 3 1-6 1" fill="var(--jq-s0)" />
    </g>
  );
}

export function PeakSeal() {
  return (
    <svg viewBox="0 0 48 24" className="jq-seal">
      <g
        stroke="currentColor"
        fill="none"
        strokeWidth="1.35"
        strokeLinecap="round"
      >
        <path d="M3 19 13 8l5 4L25 3l7 9 5-4 8 11ZM14 19 25 3l13 16" />
        <path d="m20 11 5-1 1 3 3-1M4 6h4M40 6h4" />
      </g>
      <circle r="2.5" cx="34" cy="5" fill="currentColor" />
    </svg>
  );
}
