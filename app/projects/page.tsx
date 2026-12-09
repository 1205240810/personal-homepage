import '@/components/world/editorial.css';
import { SiteHeader } from '@/components/site/site-header';
import { ProjectsView } from '@/components/world/projects-view';
import { IcpFilingLink } from '@/components/icp-filing-link';
export const metadata = { title: 'GitHub 项目 · 徒手拆机甲' };
export default function Projects() {
  return (
    <main className="reading-page editorial-page">
      <SiteHeader current="projects" />
      <header className="ed-title">
        <p>PROJECTS</p>
        <h1>作品与源码</h1>
      </header>
      <ProjectsView standalone />
      <footer className="reading-footer">
        <IcpFilingLink />
      </footer>
    </main>
  );
}
