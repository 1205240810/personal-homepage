// A changing coastal panorama, not a geographic plot of personal locations.
const ranges = [
  'M-25 355L68 300 128 315 204 247 266 275 336 226 428 259 526 212 578 230 700 166 820 205V480H-25Z',
  'M-10 380L142 331 202 346 311 277 372 300 474 244 545 291 622 257 650 223 706 234 805 187V480H-10Z',
  'M-10 404L137 375 228 402 336 382 420 303 514 350 607 317 697 280 797 304 805 480H-10Z',
];
const marks = [
  [97, 305],
  [212, 248],
  [335, 242],
  [464, 154],
  [592, 186],
  [698, 101],
];
export function Horizon({ index }: { index: number }) {
  const [x, y] = marks[index];
  return (
    <svg
      className="horizon"
      viewBox="0 0 760 450"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".67" stopColor="var(--haze)" />
        </linearGradient>
        <linearGradient id="sun" x1="0" x2="0" y2="1">
          <stop stopColor="var(--sun)" />
          <stop offset="1" stopColor="var(--haze)" />
        </linearGradient>
        <linearGradient id="sea" x1="0" x2="0" y2="1">
          <stop stopColor="var(--mount)" />
          <stop offset="1" stopColor="var(--sea)" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H760V450H0Z" />
      <circle cx="472" cy="195" r="135" fill="url(#sun)" />
      <g stroke="var(--haze)" strokeWidth="2">
        <path d="M150 128H376M283 132H369M530 226H694M558 230H675M536 234H581M325 200H455" />
      </g>
      {ranges.map((d, i) => (
        <path key={i} d={d} fill="var(--mount)" opacity={0.28 + 0.23 * i} />
      ))}
      <path fill="url(#sea)" d="M0 351H760V450H0Z" />
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          d={
            'M' +
            (470 + Math.cos(i * 5) * 65 - i) +
            ' ' +
            (355 + i * 3) +
            'h' +
            ((i % 4) * 13 + 7)
          }
          stroke="var(--haze)"
          strokeWidth="1.25"
          opacity=".56"
        />
      ))}
      <path
        fill="var(--shore)"
        d="M583 357 610 348 634 347 648 344 661 330 678 325 698 319 725 316 751 303 785 305V373L689 364Z"
      />
      <g fill="var(--shore)">
        <path d="M641 348 646 267H658L663 341ZM642 260H662V266H642ZM642 246 652 237 662 246ZM644 248H647V261H644ZM657 248H660V261H657Z" />
        <path d="M622 347V330L632 322 642 330V347ZM667 341V311L678 304 689 311V341Z" />
        <path d="M648 249H656V258H648Z" fill="#ffe3a7" />
        <path d="M698 322 702 300 706 322ZM706 322 712 292 717 322ZM726 318 734 277 743 318Z" />
        <path d="M374 321 370 332 357 334 363 338 390 338 395 334 376 333Z" />
      </g>
      <path
        fill="var(--shore)"
        d="M85 450 139 415 225 414 312 389 383 412 469 428 558 450Z"
      />
      <path d="M254 414V340" stroke="var(--shore)" strokeWidth="3" />
      <path d="M255 341 299 348 255 357Z" fill="var(--sun)" />
      <polyline
        points={marks.map((point) => point.join(',')).join(' ')}
        fill="none"
        stroke="var(--trail)"
        strokeWidth="1.4"
        strokeDasharray="4 7"
      />
      {marks.map(([a, b], i) => (
        <circle
          key={i}
          cx={a}
          cy={b}
          r={5}
          stroke="var(--trail)"
          strokeWidth="1.5"
          fill="var(--haze)"
        />
      ))}
      <g
        style={{ transform: 'translate(' + x + 'px,' + y + 'px)' }}
        className="horizon-hover"
      >
        <circle
          r="13"
          fill="var(--shore)"
          stroke="var(--haze)"
          strokeWidth="3"
        />
        <circle r="4" fill="#ff9a59" />
        <text y="-28" fill="var(--trail)" textAnchor="middle">
          {[2019, 2020, 2021, 2022, 2023, 2025][index]}
        </text>
      </g>
    </svg>
  );
}
