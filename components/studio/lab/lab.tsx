/* oxlint-disable nextjs/no-html-link-for-pages -- Open the original post in its reading layout. */
'use client';
import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import {
  experiments,
  findExperiment,
  type LabId,
} from '@/lib/studio/experiments';
import { Pack } from './pack';
import { Paths } from './paths';
import { Bridges } from './bridges';
import { Nim } from './nim';
import { Anneal } from './anneal';
import '../studio.css';
import './lab.css';
const panes = {
  pack: Pack,
  path: Paths,
  bridges: Bridges,
  nim: Nim,
  anneal: Anneal,
};

export function Lab({
  active,
  embedded = false,
}: {
  active: LabId;
  embedded?: boolean;
}) {
  const [id, setId] = useState(active);
  useEffect(() => {
    if (embedded) return;
    const pop = () =>
      setId(
        findExperiment(
          new URL(location.href).searchParams.get('experiment') ?? '',
        ).id,
      );
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, [embedded]);
  const item = findExperiment(id),
    Pane = panes[id];
  return (
    <div className={embedded ? 'studio algo' : 'algo'}>
      {!embedded && (
        <nav className="algo-tabs" aria-label="切换算法">
          {experiments.map((tab, i) => (
            <a
              aria-current={id === tab.id ? 'page' : undefined}
              key={tab.id}
              href={'/lab?experiment=' + tab.id}
              onClick={(e) => {
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.button !== 0
                )
                  return;
                e.preventDefault();
                if (tab.id !== id) {
                  history.pushState(null, '', e.currentTarget.href);
                  setId(tab.id);
                }
              }}
            >
              <small>0{i + 1}</small>
              {tab.name}
            </a>
          ))}
        </nav>
      )}
      <div className="algo-heading">
        <div>
          <span className="st-tone">{item.topic}</span>
          <h2>
            {item.title}
            <em>.</em>
          </h2>
        </div>
        {embedded ? (
          <a href={'/lab?experiment=' + item.id} className="st-link">
            独立打开 <ArrowUpRight size={15} />
          </a>
        ) : (
          item.article && (
            <a className="st-link" href={'/posts/' + item.article}>
              <BookOpen size={16} /> 阅读原文 <ArrowUpRight size={15} />
            </a>
          )
        )}
      </div>
      <Pane />
    </div>
  );
}
