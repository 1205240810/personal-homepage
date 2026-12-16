import { memo } from 'react';
/** Draw each line once, avoiding discontinuities between fractional-width
 * intersections at low pixel ratios. cqi follows the fieldset's content box. */
export const StoneLines = memo(function StoneLines({ size }: { size: number }) {
  const extent = size - 1;
  const d = Array.from(
    { length: size },
    (_, i) => 'M0 ' + i + 'H' + extent + 'M' + i + ' 0V' + extent,
  ).join(' ');
  return (
    <div className="go-lines" aria-hidden="true">
      <svg viewBox={`-0.5 -0.5 ${size} ${size}`}>
        <path
          d={d}
          stroke="currentColor"
          fill="none"
          strokeWidth={1}
          strokeLinecap="square"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="go-numbers">
        {Array.from({ length: size }, (_, i) => (
          <i key={i}>{size - i}</i>
        ))}
      </div>
      <div className="go-letters">
        {Array.from('ABCDEFGHJKLMNOPQRST'.slice(0, size), (letter) => (
          <i key={letter}>{letter}</i>
        ))}
      </div>
    </div>
  );
});
