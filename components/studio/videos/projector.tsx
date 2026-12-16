/** A two-reel projector. Only the spool faces move, once, when the screen opens. */
function Reel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + r / 96 + ')'}>
      <circle
        cx="9"
        cy="4"
        r="95"
        fill="#0c1521"
        stroke="#c6d4dc"
        strokeWidth="1.5"
      />
      <circle r="96" fill="url(#reel)" stroke="#edf1eb" strokeWidth="1.75" />
      <circle
        r="89"
        fill="none"
        stroke="#172834"
        strokeWidth="1"
        opacity=".6"
      />
      <circle
        r="84"
        fill="none"
        stroke="#132731"
        strokeWidth="1"
        strokeDasharray="1 4"
      />
      <g className="film-spool">
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={'rotate(' + 60 * i + ')'}>
            <circle
              cy="-54"
              r="22.5"
              fill="#263d4c"
              stroke="#f2f7f7"
              strokeWidth="1.7"
            />
            <circle cx="2" cy="-52" r="20.5" fill="#101b26" />
            <path
              d="M-18 -63Q0 -69 19 -63M-17 -43Q0 -47 18 -43"
              stroke="#354b5c"
              strokeWidth="1.3"
              fill="none"
            />
          </g>
        ))}
      </g>
      <circle r="22" fill="url(#body)" stroke="#f1f2e8" strokeWidth="2" />
      <circle r="15" fill="#152632" stroke="#0a1723" />
      <circle r="7" fill="#ff874d" />
      <path d="M-3 0h6" stroke="#152632" strokeWidth="1.6" />
    </g>
  );
}
export function Projector() {
  return (
    <svg
      className="film-projector"
      viewBox="0 0 650 470"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="reel" x1="10%" x2="85%" y2="98%">
          <stop stopColor="#fcf9ed" />
          <stop offset=".32" stopColor="#bbcbd0" />
          <stop offset=".52" stopColor="#e4eceb" />
          <stop offset="1" stopColor="#718594" />
        </linearGradient>
        <linearGradient id="body" x1="0" x2=".5" y2="1">
          <stop stopColor="#638093" />
          <stop offset=".4" stopColor="#3f586a" />
          <stop offset="1" stopColor="#203441" />
        </linearGradient>
        <linearGradient id="beam">
          <stop stopColor="#ff9a57" stopOpacity="0" />
          <stop offset=".75" stopColor="#ffd6a0" stopOpacity=".3" />
          <stop offset="1" stopColor="#fffce3" stopOpacity=".9" />
        </linearGradient>
        <radialGradient id="bulb">
          <stop stopColor="#fff6ce" />
          <stop offset=".18" stopColor="#ffdca1" stopOpacity=".84" />
          <stop offset="1" stopColor="#f48b4a" stopOpacity="0" />
        </radialGradient>
        <pattern id="vents" width="7" height="32" patternUnits="userSpaceOnUse">
          <rect width="3" height="30" rx="1.5" fill="#132331" />
        </pattern>
      </defs>
      <ellipse cx="371" cy="413" rx="207" ry="11" fill="#070d13" opacity=".4" />
      <path
        d="M104 413H618M105 418H150M554 418H590"
        stroke="#aabfc7"
        opacity=".36"
      />
      <path d="M0 130 162 235V284L0 362Z" fill="url(#beam)" />
      <path d="M6 195 161 233M13 315 164 279" stroke="url(#beam)" />
      <path d="M292 373H470L494 410H264Z" fill="#192a39" stroke="#94abb8" />
      <path d="M293 373H452L469 408H264Z" fill="url(#body)" />
      <rect
        x="237"
        y="401"
        width="268"
        height="13"
        rx="5"
        fill="#101f2a"
        stroke="#708592"
      />
      <rect x="237" y="401" width="239" height="8" rx="4" fill="url(#reel)" />
      <path
        d="M211 306C151 284 222 167 289 140L421 112C488 95 561 171 499 266L438 322"
        stroke="#c4d2d4"
        strokeWidth="4"
      />
      <path
        d="M303 236 253 122M395 232 460 120"
        stroke="#0c1f29"
        strokeWidth="28"
      />
      <path
        d="M300 235 250 120M389 235 456 123"
        stroke="url(#body)"
        strokeWidth="19"
      />
      <Reel x={244} y={119} r={90} />
      <Reel x={461} y={105} r={100} />
      <path
        d="M397 214h89l41 11v144l-36 8h-94Z"
        fill="#172734"
        stroke="#627984"
        strokeWidth="2"
      />
      <rect
        x="219"
        y="211"
        width="274"
        height="166"
        rx="20"
        fill="url(#body)"
        stroke="#aec4cc"
        strokeWidth="1.8"
      />
      <rect
        x="226"
        y="218"
        width="260"
        height="151"
        rx="15"
        stroke="#142634"
        strokeWidth="2"
      />
      <rect
        x="273"
        y="229"
        width="198"
        height="75"
        rx="8"
        fill="#142734"
        stroke="#668091"
      />
      <rect x="285" y="240" width="119" height="52" rx="2" fill="#f15b28" />
      <path
        d="M302 254H344M302 263H357M302 278H317"
        stroke="#ffdeab"
        strokeWidth="3"
      />
      <text
        x="377"
        y="281"
        fontFamily="monospace"
        fontSize="12"
        fill="#151f28"
        textAnchor="middle"
      >
        16
      </text>
      <circle
        cx="438"
        cy="267"
        r="22"
        fill="#18222b"
        stroke="#778c96"
        strokeWidth="3"
      />
      <circle cx="438" cy="267" r="16" fill="url(#reel)" />
      <path d="m438 256 6-4" stroke="#151f28" strokeWidth="3" />
      <rect x="342" y="320" width="129" height="32" fill="url(#vents)" />
      {[246, 276, 306].map((x) => (
        <g key={x}>
          <circle cx={x} cy="337" r="10" fill="#101f2b" stroke="#92abb7" />
          <circle
            cx={x}
            cy="337"
            r="6"
            fill={x === 246 ? '#f67938' : 'url(#reel)'}
          />
        </g>
      ))}
      <path
        d="M155 229H217V218H245Q255 218 255 227V291Q255 300 245 300H217V287H155Z"
        fill="#14232a"
        stroke="#889aa4"
        strokeWidth="2"
      />
      <rect x="191" y="229" width="17" height="58" fill="url(#reel)" />
      <path d="M155 235H189M157 276H189" stroke="#66818d" strokeWidth="3" />
      <ellipse
        cx="156"
        cy="258"
        rx="9"
        ry="31"
        fill="#fffce7"
        stroke="#ffad60"
        strokeWidth="4"
      />
      <circle cx="154" cy="258" r="65" fill="url(#bulb)" />
    </svg>
  );
}
