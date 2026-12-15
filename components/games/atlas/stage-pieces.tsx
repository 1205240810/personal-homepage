import type { Noun } from '@/lib/games/rulewords';

/** The playfield is scaled as one coordinate system. Each object occupies
 * one tile regardless of the host's emoji fonts or text zoom preferences. */
export function TypePiece({ piece }: { piece: Noun }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {piece === 'bot' ? (
        <>
          <ellipse cx="31" cy="55" rx="22" ry="5" fill="#52270650" />
          <path d="M23 15V8m0 0h-5" stroke="#49302a" strokeWidth="3" />
          <circle
            cx="17"
            cy="8"
            r="4"
            fill="#f46121"
            stroke="#703322"
            strokeWidth="1.8"
          />
          <path
            d="M18 33l-7 2-2 10 6 2 8-6m22-8 8 1 2 10-8 2-3-5"
            fill="#4b4945"
            stroke="#41302c"
            strokeWidth="3"
          />
          <rect
            x="16"
            y="27"
            width="32"
            height="24"
            rx="10"
            fill="#f6a524"
            stroke="#502d25"
            strokeWidth="2.75"
          />
          <path
            d="M17 47l-4 8h13l1-7m10 0 1 7h13l-5-9"
            fill="#463633"
            stroke="#3e2c27"
            strokeWidth="2.5"
          />
          <path
            d="M21 12Q30 8 43 12L50 20V32L43 38H19L13 30V21Z"
            fill="#ffefc3"
            stroke="#582e1b"
            strokeWidth="3"
          />
          <path d="M15 21l5-7h9l-3 11H15" fill="#ff991a" />
          <rect x="19" y="19" width="28" height="15" rx="7" fill="#322823" />
          <path d="M29 24v5m10-5v5" stroke="#ffca59" strokeWidth="3.8" />
          <path d="M27 42h10" stroke="#fff1a8" strokeWidth="3.4" />
        </>
      ) : piece === 'wall' ? (
        <>
          <rect
            x=".6"
            y=".6"
            width="62.8"
            height="62.8"
            rx="6"
            fill="#58342c"
            stroke="#331915"
          />
          <path d="M2 5Q2 2 6 2H58Q62 2 62 6V51L56 56H7L2 51Z" fill="#986449" />
          <path d="M5 6H58M6 30H59" stroke="#e7a770" strokeWidth="3" />
          <path
            d="M3 27H61M20 4V27M42 29V55M5 51H58"
            stroke="#573627"
            strokeWidth="4"
          />
          <path d="M25 6V21M47 33V45" stroke="#bc8862" strokeWidth="3" />
        </>
      ) : piece === 'rock' ? (
        <>
          <path
            d="M11 22 25 11 43 13 54 25 56 43 44 55 19 54 7 41Z"
            fill="#6d6671"
            stroke="#392e36"
            strokeWidth="3"
          />
          <path d="M12 23 25 13 42 15 47 23 27 31Z" fill="#e7ddd6" />
          <path d="M12 23 27 31 21 47 9 40Z" fill="#a79d9d" />
          <path d="M29 34 47 23 53 40 41 49 23 47Z" fill="#847d86" />
        </>
      ) : piece === 'flag' ? (
        <>
          <path d="M18 9V54" stroke="#392d35" strokeWidth="5" />
          <path
            d="M19 11Q30 6 39 12T56 11L51 27 54 33Q44 38 36 32T19 32Z"
            stroke="#842718"
            strokeWidth="2.6"
            fill="#eb421e"
          />
          <path d="M24 14Q30 12 37 16" stroke="#ffa16c" strokeWidth="3" />
          <path d="M8 56H32L28 49H12Z" fill="#444546" />
          <circle
            cx="18"
            cy="9"
            r="4"
            stroke="#684522"
            strokeWidth="2"
            fill="#f8c33a"
          />
        </>
      ) : piece === 'gear' ? (
        <>
          <path
            d="M27 4h10l2 8 5 2 7-3 6 8-5 6 1 4 7 3-1 10-9 1-4 5 2 7-9 4-5-6h-6l-5 6-9-5 3-7-4-5-8-1-1-10 8-3 2-5-5-6 7-7 7 4 4-2Z"
            fill="#27787b"
            stroke="#254448"
            strokeWidth="2.5"
          />
          <circle cx="32" cy="32" r="14" stroke="#b8e4c6" strokeWidth="3" />
          <circle
            cx="32"
            cy="32"
            r="8"
            fill="#ffe9ab"
            stroke="#214e54"
            strokeWidth="3"
          />
        </>
      ) : (
        <>
          <rect
            width="64"
            height="64"
            fill={piece === 'water' ? '#0f72a0' : '#c4341a'}
          />
          <path
            d="M0 6Q12-1 20 6T40 6T64 6V34Q52 47 39 34T15 35T0 35Z"
            fill={piece === 'water' ? '#1eabba' : '#f47619'}
          />
          <path
            d="M-5 17Q4 9 14 17T34 17T54 17T74 17M-2 45Q12 36 22 45T42 45T62 45"
            stroke={piece === 'water' ? '#abedff' : '#ffe064'}
            strokeWidth="4"
          />
          <circle cx="29" cy="27" r="3" fill="#fff6c7" />
        </>
      )}
    </svg>
  );
}

export function Traveller() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 56 60"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="29" cy="54" rx="18" ry="4" fill="#07082b60" />
      <path
        d="M19 30Q14 35 4 35L11 42 5 47Q21 48 27 38"
        fill="currentColor"
        stroke="#2a204e"
        strokeWidth="2"
      />
      <path d="M25 43l-3 10m11-11 6 10" stroke="#201934" strokeWidth="7" />
      <path
        d="M22 27L17 44 28 48 43 43 37 26"
        fill="currentColor"
        stroke="#282245"
        strokeWidth="2.3"
      />
      <path
        d="M23 27L35 43 42 41"
        stroke="#fff"
        strokeOpacity=".6"
        strokeWidth="3"
      />
      <path
        d="M13 23Q14 8 31 4 48 12 47 24L43 30 22 33Z"
        stroke="#2e1c42"
        strokeWidth="2.5"
        fill="currentColor"
      />
      <path d="M20 19 32 13 43 18" stroke="#fff7da" strokeWidth="2.8" />
      <path d="M21 24Q32 12 44 23T28 32Z" fill="#282242" />
      <path d="M32 23v4m7-4v4" stroke="#fff" strokeWidth="2.3" />
      <path d="M34 34Q42 32 47 37" stroke="#54364a" strokeWidth="5" />
    </svg>
  );
}
