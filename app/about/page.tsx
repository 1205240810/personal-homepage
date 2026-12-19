import '@/components/world/editorial.css';
import { SiteFooter } from '@/components/site/site-footer';
import { SiteHeader } from '@/components/site/site-header';
import { ProfileView } from '@/components/world/archive-reader';
export const metadata = { title: '关于我 · 徒手拆机甲' };
export default function About() {
  return (
    <>
      <SiteHeader current="about" />
      <main className="reading-page editorial-page">
        <ProfileView standalone />
        <SiteFooter back={{ href: '/', label: '首页' }} />
      </main>
    </>
  );
}
