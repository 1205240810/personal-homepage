/** Small exploded view of a six-button arcade stick. All layers share one
 * projection, including the bores under the keys and the four case screws. */
export function ArcadeStick() {
  const buttons = [
    [83, 36],
    [110, 29],
    [137, 26],
    [86, 62],
    [113, 55],
    [140, 52],
  ];
  const screws = [
    [10, 10],
    [153, 10],
    [10, 87],
    [153, 87],
  ];
  return (
    <svg
      className="arcade-stick"
      viewBox="0 0 258 166"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform="translate(87 32) matrix(1 .31 -.77 .44 0 0)">
        <rect
          width="164"
          height="97"
          rx="10"
          transform="translate(42 54)"
          fill="currentColor"
        />
        <rect
          width="164"
          height="97"
          rx="10"
          transform="translate(31 40)"
          fill="var(--surface-sunk)"
          strokeWidth="2"
        />
        <rect x="35" y="44" width="156" height="89" rx="8" />
        <g strokeDasharray="3 4" strokeOpacity=".6">
          {screws.map(([x, y]) => (
            <path key={x + '-' + y} d={`M${x} ${y} l31 40`} />
          ))}
        </g>
        <rect
          width="164"
          height="97"
          rx="9"
          transform="translate(4 5)"
          fill="currentColor"
        />
        <rect
          width="164"
          height="97"
          rx="9"
          fill="var(--paper)"
          strokeWidth="2"
        />
        {screws.map(([x, y]) => (
          <circle key={x + '-' + y} cx={x} cy={y} r="2.5" />
        ))}
        <circle cx="41" cy="49" r="24" strokeOpacity=".28" />
        <circle cx="41" cy="49" r="19" fill="currentColor" />
        <circle cx="41" cy="49" r="13.5" stroke="var(--paper)" />
        {buttons.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle r="11" fill="currentColor" />
            <circle r="7.6" stroke="var(--paper)" strokeOpacity=".6" />
          </g>
        ))}
        {buttons.map(([x, y], i) => (
          <g key={x} transform={`translate(${x - 8} ${y - 10.4})`}>
            <circle r="10" fill="currentColor" />
            <circle
              cx="-3.08"
              cy="-4"
              r="10"
              fill={i < 3 ? 'var(--signal)' : 'var(--paper)'}
              strokeWidth="1.7"
            />
          </g>
        ))}
      </g>
      <path d="M85.3 33v31q5 4 10 0V33" fill="var(--paper)" strokeWidth="1.7" />
      <path d="M92.8 34v31" strokeWidth="3" />
      <circle cx="90.3" cy="25" r="19" fill="var(--signal)" strokeWidth="1.6" />
      <path
        d="M77 21q3-8 11-9"
        stroke="white"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
