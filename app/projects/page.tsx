import '@/components/world/editorial.css';
import { SiteHeader } from '@/components/site/site-header';
import { ProjectsView } from '@/components/world/projects-view';
import { SiteFooter } from '@/components/site/site-footer';
export const metadata = { title: 'GitHub 项目 · 徒手拆机甲' };
export default function Projects() {
  return (
    <>
      <SiteHeader current="projects" />
      <main className="reading-page editorial-page">
        <ProjectsView standalone />
        <SiteFooter back={{ href: '/workbench', label: '工作台' }} />
      </main>
    </>
  );
}
