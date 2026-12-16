/* oxlint-disable nextjs/no-html-link-for-pages -- Let readers open the full workspace directly. */
'use client';
import { lazy, Suspense, useState, useRef, useEffect } from 'react';
import { ArrowUpRight, ChevronDown, FlaskConical } from 'lucide-react';
import { experiments } from '@/lib/studio/experiments';
import './article-experiment.css';

const InlineLab = lazy(() =>
  import('./lab/lab').then((m) => ({ default: m.Lab })),
);
export function ArticleExperiment({ slug }: { slug: string }) {
  const [started, start] = useState(false);
  const container = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (container.current?.open) start(true);
  }, []);
  if (slug === 'icpc-2022-hefei')
    return (
      <a className="exp-callout" href="/journey?year=2022#recap">
        回到合肥赛场，试试当时的选择 <ArrowUpRight size={16} />
      </a>
    );
  const item = experiments.find((e) => e.article === slug);
  if (!item) return null;
  return (
    <details
      ref={container}
      className="exp-inline"
      onToggle={(e) => start(e.currentTarget.open)}
    >
      <summary className="exp-callout">
        <FlaskConical size={18} />
        <span>动手试试</span>
        {item.title}
        <ChevronDown size={17} />
      </summary>
      {started && (
        <Suspense fallback={<p aria-live="polite">正在准备实验…</p>}>
          <InlineLab active={item.id} embedded />
        </Suspense>
      )}
    </details>
  );
}
