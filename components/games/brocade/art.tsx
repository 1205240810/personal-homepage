// 颜色和花纹成对出现。线轴保留立体绕线，织物和牌背共用一张纹样图。
const L = 'color-mix(in srgb, var(--c) 45%, #fff)';
const D = 'color-mix(in srgb, var(--c) 60%, #000)';

/** 线轴：两端木盘，中间绕满丝线。 */
export function Spool() {
  return (
    <svg className="bc-spool" viewBox="0 0 40 40" aria-hidden="true">
      <ellipse cx="20" cy="35" rx="13" ry="3" fill="rgb(0 0 0 / .2)" />
      <rect x="9" y="8" width="22" height="24" rx="3" fill="var(--c)" />
      <path
        d="M9 11h22M9 14h22M9 17h22M9 20h22M9 23h22M9 26h22M9 29h22"
        stroke={D}
        strokeWidth=".7"
        opacity=".55"
      />
      <path d="M12 9v22" stroke={L} strokeWidth="2.2" opacity=".7" />
      <rect
        x="5"
        y="4"
        width="30"
        height="5"
        rx="2.5"
        className="bc-spool-wood"
      />
      <rect
        x="5"
        y="31"
        width="30"
        height="5"
        rx="2.5"
        className="bc-spool-wood"
      />
      <path
        d="M31 22c4 2 5 6 3 10"
        stroke="var(--c)"
        strokeWidth="1.2"
        fill="none"
      />
    </svg>
  );
}

export const MOTIF = [
  '丹凤',
  '云鹭',
  '跃鲤',
  '腾龙',
  '玉兰',
  '金线',
  '宫阙',
  '双凤',
];
export function Swatch({ index }: { index: number }) {
  return (
    <span
      className="bc-swatch"
      aria-hidden="true"
      style={{
        backgroundPosition:
          ((index % 4) * 100) / 3 + '% ' + (index >= 4 ? '100%' : '0%'),
      }}
    />
  );
}
