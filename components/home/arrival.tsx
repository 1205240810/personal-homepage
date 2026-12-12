/* oxlint-disable nextjs/no-img-element -- Static, pre-encoded local artwork. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Demos and games have independent document lifecycles. */
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { MusicControl } from '@/components/world/music-control';
import { IcpFilingLink } from '@/components/icp-filing-link';
import { Mechanism } from './mechanism';
import { GAMES } from '@/lib/games/catalog';
import { WORKBENCH_PROJECTS } from '@/lib/workbench-projects';
import './arrival.css';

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
            <a href="/workbench?project=intelligent-album-demo#lab">
              <div className="folio-sample photo-sample">
                <img
                  alt="暖光透过冬夜里悬挂的油纸伞"
                  src="/art/album/preview/8-1280.webp"
                  width={1350}
                  height={1800}
                />
              </div>
              <h3>
                智能相册分析
                <ArrowUpRight />
              </h3>
              <p>按季节、时间和画面特征找照片</p>
            </a>
            <a href="/workbench?project=ospf-v2-demo#lab">
              <div className="folio-sample network-sample">
                <img
                  src="/art/network-lab.svg"
                  alt="在三层透明机架间互联的路由节点"
                  width={600}
                  height={360}
                />
              </div>
              <h3>
                OSPF 网络实验
                <ArrowUpRight />
              </h3>
              <p>配置四个节点，验证网络连通性</p>
            </a>
            <a href="/games">
              <div className="folio-sample game-sample">
                <img
                  src="/art/arcade/hanami.svg"
                  alt="花街七席的纸扇与花札"
                  width={400}
                  height={220}
                />
              </div>
              <h3>
                游戏室
                <ArrowUpRight />
              </h3>
              <p>
                {GAMES.length} 款游戏，{GAMES.filter((g) => g.online).length}{' '}
                款支持好友联机
              </p>
            </a>
          </div>
        </section>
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
        <footer className="folio-footer">
          <a href="/about">
            关于徒手拆机甲
            <ArrowUpRight size={15} />
          </a>
          <a href="/workbench#lab">
            {WORKBENCH_PROJECTS.length} 项交互实验
            <ArrowUpRight size={15} />
          </a>
          <IcpFilingLink />
        </footer>
      </main>
    </>
  );
}
