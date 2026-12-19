/* oxlint-disable nextjs/no-img-element -- Static, pre-encoded local artwork. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Demos and games have independent document lifecycles. */
import { ArrowRight, ArrowUpRight, CirclePlay } from 'lucide-react';
import { KeyboardBand } from '@/components/band/keyboard-band';
import { SiteHeader } from '@/components/site/site-header';
import { MusicControl } from '@/components/world/music-control';
import { SiteFooter } from '@/components/site/site-footer';
import { Screening } from './screening';
import './screening.css';
import { Mechanism } from './mechanism';
import { SunnyLink } from '@/components/games/sunny-link';
import { GAMES } from '@/lib/games/catalog';
import { WORKBENCH_PROJECTS } from '@/lib/workbench-projects';
import './arrival.css';

const selectedWork = [
  {
    id: 'album',
    title: '智能相册分析',
    description: '按季节、昼夜和场景筛选照片',
    href: '/workbench?project=intelligent-album-demo#lab',
  },
  {
    id: 'lab',
    title: 'OSPF 网络实验',
    description: '配置四个节点，模拟连通性测试',
    href: '/workbench?project=ospf-v2-demo#lab',
  },
  {
    id: 'arcade',
    title: '游戏室',
    description: `${GAMES.length} 款游戏，${GAMES.filter((g) => g.online).length} 款支持好友联机`,
    href: '/games',
  },
];

export default function Arrival({
  reading,
  count,
}: {
  reading: { slug: string; title: string; date: string; summary: string }[];
  count: number;
}) {
  return (
    <>
      <SiteHeader tools={<MusicControl reading={false} />} />
      <main className="folio">
        <section className="folio-lead" aria-labelledby="folio-title">
          <div className="folio-copy">
            <h1 id="folio-title">
              徒手拆机甲<span aria-hidden="true">.</span>
            </h1>
            <p>写算法，做工具，也造一些好玩的游戏。</p>
            <div className="folio-actions">
              <a href="/workbench">
                打开工作台
                <ArrowRight size={19} />
              </a>
              <a href="/explore">
                探索机甲世界
                <ArrowUpRight size={18} />
              </a>
            </div>
            <div className="folio-shortcuts">
              <SunnyLink />
              <a
                href="/videos?film=bare-hands"
                className="folio-short"
                aria-label="同名短片 00:40，徒手拆机甲"
              >
                <CirclePlay size={18} /> 同名短片 <span>00:40</span>
              </a>
            </div>
          </div>
          <Mechanism />
        </section>
        <section className="folio-picks" aria-labelledby="picks-title">
          <div className="folio-section">
            <h2 id="picks-title">精选作品</h2>
            <a href="/projects">
              全部作品
              <ArrowUpRight size={17} />
            </a>
          </div>
          <div className="folio-samples">
            {selectedWork.map(({ id, title, href, description }) => (
              <a key={id} href={href} aria-labelledby={`pick-${id}`}>
                <div className="folio-sample">
                  <img
                    src={`/art/folio/${id}-480.webp`}
                    srcSet={`/art/folio/${id}-480.webp 480w, /art/folio/${id}-960.webp 960w`}
                    sizes="(max-width: 720px) min(34vw, 190px), min(29vw, 414px)"
                    alt=""
                    width={480}
                    height={320}
                    loading="lazy"
                  />
                </div>
                <div className="folio-sample-caption" id={`pick-${id}`}>
                  <h3>
                    {title}
                    <ArrowUpRight size={19} aria-hidden="true" />
                  </h3>
                  <p>{description}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
        <Screening />
        <KeyboardBand inline />
        <section className="folio-reading" aria-labelledby="reading-title">
          <div className="folio-section">
            <h2 id="reading-title">文章选读</h2>
            <a href="/archive">
              全部 {count} 篇<ArrowUpRight size={17} />
            </a>
          </div>
          <div>
            {reading.map((post) => (
              <a
                className="folio-post"
                href={'/posts/' + post.slug}
                key={post.slug}
              >
                <time dateTime={post.date}>
                  {post.date.replaceAll('-', '.')}
                </time>
                <div>
                  <h3>{post.title}</h3>
                  <p>{post.summary}</p>
                </div>
                <ArrowUpRight size={20} />
              </a>
            ))}
          </div>
        </section>
        <SiteFooter>
          <a href="/about">
            关于徒手拆机甲
            <ArrowUpRight size={15} />
          </a>
          <a href="/workbench#lab">
            {WORKBENCH_PROJECTS.length} 项交互实验
            <ArrowUpRight size={15} />
          </a>
          <a href="/forge">
            机甲制造局 <ArrowUpRight size={15} />
          </a>
          <a href="/lab">
            算法实验室 <ArrowUpRight size={15} />
          </a>
          <a href="/tools">
            工具箱 <ArrowUpRight size={15} />
          </a>
        </SiteFooter>
      </main>
    </>
  );
}
