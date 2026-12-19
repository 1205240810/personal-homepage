/* oxlint-disable nextjs/no-html-link-for-pages -- Audio and scene lifetime is one document. */
import { KeyboardBand } from '../../components/band/keyboard-band';
import { IcpFilingLink } from '../../components/icp-filing-link';
import { ArrowUpRight } from 'lucide-react';

export const metadata = {
  title: '键盘乐队 · 徒手拆机甲',
  description:
    '用 B、A、N、D 组一支乐队。敲四个音，让橡皮鸭跟唱，再把旋律分享给朋友。',
  alternates: { canonical: 'https://tscjj.com/band' },
  openGraph: {
    title: '键盘乐队 · 徒手拆机甲',
    description: '敲四个音，让橡皮鸭接唱。',
    url: 'https://tscjj.com/band',
    images: ['https://tscjj.com/art/band/share.jpg'],
  },
};
export default function BandPage() {
  return (
    <main className="kb-page">
      <div className="kb-wrap">
        <KeyboardBand />
        <footer className="kb-foot">
          <a href="/">
            徒手拆机甲的个人主页
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <a href="/videos">
            看更多短片
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <IcpFilingLink />
        </footer>
      </div>
    </main>
  );
}
