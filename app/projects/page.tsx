import '@/components/world/editorial.css';
import { SiteHeader } from '@/components/site/site-header';
import { ProjectsView } from '@/components/world/projects-view';
import { IcpFilingLink } from '@/components/icp-filing-link';
export const metadata = { title: 'GitHub 项目 · 徒手拆机甲' };
export default function Projects() {
  return (
    <>
      <SiteHeader current="projects" />
      <main className="reading-page editorial-page">
        <ProjectsView standalone />
        <footer className="reading-footer">
          <IcpFilingLink />
        </footer>
      </main>
    </>
  );
}
