/* oxlint-disable nextjs/no-img-element -- The cover has pre-encoded WebP variants and an explicit responsive source set. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Each interactive room owns its document and audio lifecycle. */
'use client';
import { useRef, useState, type CSSProperties } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  SunMedium,
  Dices,
  Orbit,
  Map,
} from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { MusicControl } from '@/components/world/music-control';
import { IcpFilingLink } from '@/components/icp-filing-link';
import { ARRIVAL_ART } from '@/lib/arrival-art';
import { ArrivalAtmosphere } from './arrival-atmosphere';
import './arrival.css';

const experiences = [
  {
    href: '/explore',
    title: '沉睡机甲档案馆',
    note: '沿栈道走进机甲，翻看舱室里的收藏',
    icon: Map,
  },
  {
    href: '/games/junqi',
    title: '军棋',
    note: '布阵、推演暗子，和 AI 或朋友对弈',
    icon: Dices,
  },
  {
    href: '/projects',
    title: '交互作品',
    note: '从相册分析到网络拓扑，动手试一试',
    icon: Orbit,
  },
];

function Cover() {
  const [index, setIndex] = useState(0);
  const [lights, setLights] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const art = ARRIVAL_ART[index];
  const step = (by: number) =>
    setIndex((i) => (i + by + ARRIVAL_ART.length) % ARRIVAL_ART.length);
  return (
    <figure className="cover" aria-label="机甲画集">
      <div
        ref={frame}
        className={lights ? 'cover-frame lit' : 'cover-frame'}
        style={
          { '--crop': art.desktop, '--crop-small': art.mobile } as CSSProperties
        }
      >
        <img
          src={art.src}
          alt={art.alt}
          width={1536}
          height={1024}
          fetchPriority="high"
          srcSet={
            index === 0
              ? '/art/forest-giant-small.webp 840w, /art/forest-giant.webp 1536w'
              : undefined
          }
          sizes={
            index === 0
              ? '(max-width: 780px) 94vw, (max-width: 1350px) 54vw, 726px'
              : undefined
          }
        />
        <ArrivalAtmosphere surfaceRef={frame} lightsOn={lights} />
        <div className="cover-light" aria-hidden="true" />
      </div>
      <figcaption>
        <span className="cover-caption" aria-live="polite" aria-atomic="true">
          <b>FIG. {String(index + 1).padStart(2, '0')}</b>
          {art.title}
        </span>
        <span className="cover-scale" aria-hidden="true">
          {ARRIVAL_ART.map((item, i) => (
            <i key={item.id} data-current={i === index || undefined} />
          ))}
        </span>
        <button
          type="button"
          title="检修灯"
          aria-label={lights ? '关闭检修灯' : '打开检修灯'}
          aria-pressed={lights}
          onClick={() => setLights((v) => !v)}
        >
          <SunMedium size={18} />
        </button>
        <button
          type="button"
          aria-label="上一幅机甲画"
          onClick={() => step(-1)}
        >
          <ArrowLeft size={19} />
        </button>
        <button type="button" aria-label="下一幅机甲画" onClick={() => step(1)}>
          <ArrowRight size={19} />
        </button>
      </figcaption>
    </figure>
  );
}

export default function Arrival({
  reading,
  count,
}: {
  reading: { slug: string; title: string; date: string }[];
  count: number;
}) {
  return (
    <div className="edition">
      <SiteHeader tools={<MusicControl reading={false} />} />
      <main>
        <section className="edition-hero" aria-labelledby="edition-title">
          <div className="edition-intro">
            <p className="edition-kicker" lang="en">
              TSCJJ / PERSONAL JOURNAL
            </p>
            <h1 id="edition-title">
              徒手拆机甲<span>。</span>
            </h1>
            <p className="edition-deck">写算法，做些好玩的东西。</p>
            <p className="edition-note">
              这里收着我的竞赛笔记、工程作品和自制游戏。也可以走进机甲，沿着舱室慢慢逛。
            </p>
            <div className="edition-actions">
              <a href="/workbench">
                打开工作台 <ArrowRight size={19} />
              </a>
              <a href="/games">
                游戏室 <ArrowUpRight size={18} />
              </a>
            </div>
          </div>
          <Cover />
        </section>
        <div className="edition-index">
          <section aria-labelledby="edition-read">
            <header>
              <h2 id="edition-read">选读</h2>
              <a href="/archive">
                全部 {count} 篇 <ArrowUpRight size={16} />
              </a>
            </header>
            {reading.map((p) => (
              <a
                key={p.slug}
                className="edition-story"
                href={'/posts/' + p.slug}
              >
                <time dateTime={p.date}>{p.date.replaceAll('-', '.')}</time>
                <span>{p.title}</span>
                <ArrowUpRight size={17} />
              </a>
            ))}
          </section>
          <section aria-labelledby="edition-play">
            <header>
              <h2 id="edition-play">去体验</h2>
              <ArrowDownRight aria-hidden="true" size={22} />
            </header>
            {experiences.map(({ href, title, note, icon: Icon }) => (
              <a className="edition-experience" href={href} key={href}>
                <Icon size={24} strokeWidth={1.5} />
                <span>
                  {title}
                  <small>{note}</small>
                </span>
                <ArrowUpRight size={17} />
              </a>
            ))}
          </section>
        </div>
      </main>
      <footer>
        <a href="/about">关于徒手拆机甲</a>
        <IcpFilingLink />
      </footer>
    </div>
  );
}
