'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Article } from '@/lib/content/source';

export function ReadingContents({
  headings,
  embedded,
  id,
}: {
  headings: Article['headings'];
  embedded: boolean;
  id?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const panel = ref.current;
    if (!panel || embedded) return;
    const desktop = window.matchMedia('(min-width: 961px)');
    const matchWidth = () => {
      panel.open = desktop.matches;
    };
    matchWidth();
    desktop.addEventListener('change', matchWidth);
    const targets = headings.map(({ id }) => document.getElementById(id));
    let frame = 0;
    function markSection() {
      frame = 0;
      // A fast jump can skip a heading entirely. Find the last heading above
      // the sticky bar even if no heading is visible at the new position.
      let lo = 0;
      let hi = targets.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        const node = targets[mid];
        if (node && node.getBoundingClientRect().top > 92) hi = mid;
        else lo = mid + 1;
      }
      const bottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      setActive(bottom ? headings.length - 1 : Math.max(0, lo - 1));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(markSection);
    }
    const article = panel.closest('article');
    const observer = new ResizeObserver(schedule);
    if (article) observer.observe(article);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const followLink = () => {
      if (id && location.hash === '#' + encodeURIComponent(id))
        panel.open = true;
      schedule();
    };
    followLink();
    window.addEventListener('hashchange', followLink);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      desktop.removeEventListener('change', matchWidth);
      window.removeEventListener('hashchange', followLink);
    };
  }, [headings, embedded, id]);

  function revealCurrent() {
    const nav = ref.current?.querySelector('nav');
    const link = nav?.querySelector('a[aria-current]');
    if (!nav || !link || !nav.clientHeight) return;
    const bounds = nav.getBoundingClientRect();
    const rect = link.getBoundingClientRect();
    if (rect.top < bounds.top || rect.bottom > bounds.bottom) {
      // Move only this rail. scrollIntoView would also move the article.
      nav.scrollTop += rect.top - bounds.top - nav.clientHeight / 3;
    }
  }
  useEffect(revealCurrent, [active]);
  return (
    <details className="reading-toc" id={id} ref={ref} onToggle={revealCurrent}>
      <summary>
        <span>文章目录 · {headings.length} 节</span>
        {!embedded && (
          <>
            <span className="toc-position" aria-hidden="true">
              {headings[active]?.title}
            </span>
            <ChevronDown size={16} aria-hidden="true" />
          </>
        )}
      </summary>
      <nav aria-label="文章目录">
        {headings.map((heading, i) => (
          <a
            key={heading.id}
            href={`#${encodeURIComponent(heading.id)}`}
            aria-current={!embedded && active === i ? 'location' : undefined}
            onClick={() => {
              if (
                ref.current &&
                !embedded &&
                window.matchMedia('(max-width: 960px)').matches
              )
                ref.current.open = false;
            }}
            style={{
              paddingLeft: (heading.level - 2) * 12 + (embedded ? 0 : 13),
            }}
          >
            {heading.title}
          </a>
        ))}
      </nav>
    </details>
  );
}
