import { ArrowUpRight, Code2, ExternalLink } from 'lucide-react';
import projects from '@/content/data/projects.json';
import {
  WORKBENCH_PROJECTS,
  PROJECT_PRESENTATION,
} from '@/lib/workbench-projects';

export function ProjectsView({ standalone = false }: { standalone?: boolean }) {
  return (
    <div className="projects-view">
      <a
        className="github-profile"
        href="https://github.com/1205240810"
        target="_blank"
        rel="noreferrer"
      >
        <Code2 size={17} />
        <span>
          1205240810 <small>GitHub 主页与全部仓库</small>
        </span>
        <ArrowUpRight size={16} />
      </a>
      <div className="project-list">
        {projects.map((project, index) => {
          const demo = WORKBENCH_PROJECTS.find(
            (item) => item.id === project.id,
          );
          const title = standalone && demo ? demo.title : project.title;
          return (
            <article className="project-item" key={project.id}>
              <div className="project-meta">
                <span>
                  {String(index + 1).padStart(2, '0')} /{' '}
                  {demo?.category ?? project.language}
                </span>
                <time>{project.updatedAt.slice(0, 10)}</time>
              </div>
              <div className="ed-project-copy">
                {standalone ? <h2>{title}</h2> : <h3>{title}</h3>}
                <p>{project.description}</p>
                {standalone && demo && (
                  <small>{PROJECT_PRESENTATION[demo.kind].stack}</small>
                )}
              </div>
              <div className="project-actions">
                {standalone && demo && (
                  <a
                    href={`/workbench?project=${encodeURIComponent(project.id)}#lab`}
                  >
                    在工作台试用 <ArrowUpRight size={15} />
                  </a>
                )}
                {project.demoUrl && (
                  <a href={project.demoUrl} target="_blank" rel="noreferrer">
                    打开演示 <ExternalLink size={13} />
                  </a>
                )}
                <a href={project.url} target="_blank" rel="noreferrer">
                  查看仓库 <ArrowUpRight size={14} />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
