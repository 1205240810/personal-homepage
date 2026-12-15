import type { ReactNode } from 'react';

// Eight painted tiles share one atlas. The eighth print is the card back.
export function GuestPortrait({
  p,
  className,
}: {
  p: number;
  className?: string;
}) {
  return (
    <span
      className={className}
      data-guest={p}
      style={{
        backgroundPosition:
          ((p % 4) * 100) / 3 + '% ' + (p > 3 ? 100 : 0) + '%',
      }}
      aria-hidden="true"
    />
  );
}

const GIFT_ART: ReactNode[] = [
  // 冰弦：一卷丝弦。
  <g key={0}>
    <circle
      cx="24"
      cy="24"
      r="13"
      fill="none"
      stroke="var(--c)"
      strokeWidth="2.4"
    />
    <circle
      cx="24"
      cy="24"
      r="9"
      fill="none"
      stroke="var(--c)"
      strokeWidth="1.4"
      opacity=".7"
    />
    <circle
      cx="24"
      cy="24"
      r="5"
      fill="none"
      stroke="var(--c)"
      strokeWidth="1.2"
      opacity=".5"
    />
    <path
      d="M36 28q6 4 6 12"
      stroke="var(--c)"
      strokeWidth="1.6"
      fill="none"
      strokeLinecap="round"
    />
  </g>,
  // 徽墨：墨锭与描金纹。
  <g key={1}>
    <rect x="15" y="8" width="18" height="32" rx="2.5" fill="var(--c)" />
    <rect
      x="18"
      y="12"
      width="12"
      height="16"
      rx="1"
      fill="none"
      stroke="#e2c26a"
      strokeWidth="1.2"
    />
    <path
      d="M21 17q3 3 6 0M21 22q3 3 6 0"
      stroke="#e2c26a"
      strokeWidth="1"
      fill="none"
    />
    <path d="M36 34q2 4 0 6q-2-2 0-6z" fill="var(--c)" opacity=".7" />
  </g>,
  // 团茶：压纹茶饼与一片叶。
  <g key={2}>
    <circle
      cx="24"
      cy="26"
      r="14"
      fill="color-mix(in srgb, var(--c) 30%, #fff8ea)"
      stroke="var(--c)"
      strokeWidth="2"
    />
    <circle
      cx="24"
      cy="26"
      r="8"
      fill="none"
      stroke="var(--c)"
      strokeWidth="1.2"
      strokeDasharray="2 2"
    />
    <path d="M30 9q8 0 9 8q-8 1-9-8z" fill="var(--c)" />
    <path d="M30 9l9 8" stroke="#fff8ea" strokeWidth=".8" />
  </g>,
  // 纨扇：圆扇与扇柄。
  <g key={3}>
    <circle
      cx="24"
      cy="20"
      r="13"
      fill="color-mix(in srgb, var(--c) 18%, #fffaf0)"
      stroke="var(--c)"
      strokeWidth="2"
    />
    <path
      d="M17 24q4-9 9-3t6-4"
      stroke="var(--c)"
      strokeWidth="1.3"
      fill="none"
    />
    <circle cx="29" cy="15" r="2" fill="var(--c)" opacity=".6" />
    <path
      d="M24 33v11"
      stroke="#7a4a2a"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path d="M24 44q-2 2 0 4" stroke="var(--c)" strokeWidth="1.2" fill="none" />
  </g>,
  // 玉簪：长簪与花头。
  <g key={4}>
    <path
      d="M12 40L34 14"
      stroke="color-mix(in srgb, var(--c) 70%, #fff)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {[0, 72, 144, 216, 288].map((r) => (
      <ellipse
        key={r}
        cx="36"
        cy="8"
        rx="2.6"
        ry="4.4"
        fill="var(--c)"
        transform={`rotate(${r} 36 12)`}
      />
    ))}
    <circle cx="36" cy="12" r="2" fill="#f6e3a0" />
    <path
      d="M30 22q-4 6-2 12"
      stroke="var(--c)"
      strokeWidth="1"
      fill="none"
      strokeDasharray="1.4 1.6"
    />
  </g>,
  // 酒壶：葫芦与系绳。
  <g key={5}>
    <circle cx="24" cy="17" r="7" fill="var(--c)" />
    <ellipse cx="24" cy="33" rx="11" ry="11" fill="var(--c)" />
    <rect x="21.5" y="6" width="5" height="5" rx="1" fill="#7a4a2a" />
    <path d="M17 23q7 3 14 0" stroke="#e2c26a" strokeWidth="1.8" fill="none" />
    <path d="M31 24q6 4 4 10" stroke="#e2c26a" strokeWidth="1.2" fill="none" />
    <ellipse cx="20" cy="30" rx="2.4" ry="4" fill="#fff" opacity=".25" />
  </g>,
  // 明珠：锦盒托着一颗珠。
  <g key={6}>
    <path d="M8 34h32l-4 8H12z" fill="color-mix(in srgb, var(--c) 75%, #000)" />
    <path d="M8 34q16-6 32 0" fill="var(--c)" />
    <circle
      cx="24"
      cy="23"
      r="9"
      fill="#fbf6ee"
      stroke="color-mix(in srgb, var(--c) 40%, #ccc)"
    />
    <circle cx="21" cy="20" r="3" fill="#fff" />
    <circle
      cx="24"
      cy="23"
      r="12.5"
      fill="none"
      stroke="#e8c96a"
      strokeWidth=".8"
      strokeDasharray="1 3"
    />
  </g>,
];

/** One gift's icon. */
export function GiftIcon({ g, className }: { g: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {GIFT_ART[g]}
    </svg>
  );
}

/** The favour ribbon (彩绸) — a knotted silk bow. */
export function Ribbon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20 12L4 3q-3 9 0 18zM20 12l16-9q3 9 0 18z" fill="#c8323c" />
      <path d="M20 12l-6 12h4zM20 12l6 12h-4z" fill="#a3242d" />
      <circle cx="20" cy="12" r="3.6" fill="#e6b84a" />
    </svg>
  );
}
