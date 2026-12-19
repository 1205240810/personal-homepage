/* oxlint-disable nextjs/no-html-link-for-pages -- Missing URLs can be outside the client router. */
/* oxlint-disable nextjs/no-img-element -- Transparent, pre-encoded local artwork. */
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import './missing.css';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="missing-page">
        <section>
          <div>
            <p className="missing-code">404</p>
            <h1>这一页走丢了</h1>
            <p>地址可能有变。试试右上角的搜索，或从这里继续逛。</p>
            <nav aria-label="继续浏览">
              <a href="/">
                <ArrowLeft size={18} aria-hidden="true" />
                返回首页
              </a>
              <a href="/archive">
                文章目录
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <a href="/projects">
                作品
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </nav>
          </div>
          <img
            loading="lazy"
            fetchPriority="low"
            src="/art/disassembly.webp"
            width="1448"
            height="1086"
            alt="白色机甲的头部零件拆解图"
          />
        </section>
        <SiteFooter />
      </main>
    </>
  );
}
