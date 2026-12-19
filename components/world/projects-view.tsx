/* oxlint-disable nextjs/no-img-element -- Pre-encoded, responsive project illustrations. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Project demos have their own document lifecycle. */
import {
  ArrowUpRight,
  Code2,
  ExternalLink,
  GalleryHorizontal,
  Network,
} from 'lucide-react';
import { projectCovers } from '@/lib/project-covers';
import projects from '@/content/data/projects.json';
import {
  WORKBENCH_PROJECTS,
  PROJECT_PRESENTATION,
  type PreviewKind,
} from '@/lib/workbench-projects';
import {
  DELIVERY_EDGES,
  DELIVERY_NODES,
  deliveryRoute,
} from '@/lib/workbench-demos';
import { addressPlan } from '@/lib/project-preview';

function ProjectFigure({ kind }: { kind: PreviewKind }) {
  if (kind === 'album')
    return (
      <img
        loading="lazy"
        src="/art/album/preview/8-480.webp"
        alt="相册样片中的纸伞与灯光"
        width="480"
        height="320"
      />
    );
  if (kind === 'delivery') {
    const route = deliveryRoute(3)!.path.map((i) => DELIVERY_NODES[i]);
    return (
      <svg
        viewBox="-20 -45 524 300"
        aria-label="校园路网中从餐厅到东宿舍的最短路径"
      >
        <g stroke="currentColor" strokeWidth="2.5" opacity=".32">
          {DELIVERY_EDGES.map(([i, j]) => {
            const a = DELIVERY_NODES[i],
              b = DELIVERY_NODES[j];
            return (
              <line key={i + '-' + j} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            );
          })}
        </g>
        <polyline
          points={route.map(({ x, y }) => x + ',' + y).join(' ')}
          fill="none"
          stroke="var(--signal)"
          strokeWidth="6"
        />
        {DELIVERY_NODES.map((n) => (
          <circle
            key={n.name}
            cx={n.x}
            cy={n.y}
            r="13"
            fill={route.includes(n) ? 'var(--signal)' : 'currentColor'}
          />
        ))}
      </svg>
    );
  }
  if (kind === 'network')
    return (
      <svg viewBox="0 0 320 180" aria-label="两台终端通过两台路由器连接">
        <path
          d="M36 116 L116 63 H204 L284 116"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {addressPlan(1, 20)!.map((node, i) => (
          <g
            key={node.id}
            transform={`translate(${36 + i * 82} ${node.kind === '终端' ? 116 : 63})`}
          >
            {node.kind === '终端' ? (
              <rect x="-11" y="-8" width="22" height="16" fill="currentColor" />
            ) : (
              <circle r="12" fill="var(--signal)" />
            )}
            <text textAnchor="middle" y={node.kind === '终端' ? 27 : -23}>
              {node.id}
            </text>
          </g>
        ))}
      </svg>
    );
  if (kind === 'cost') {
    const points = Array.from({ length: 120 }, (_, i) =>
      [35 + i * 2.1, 145 - (117 * 10) / (10 + i)].join(','),
    );
    return (
      <svg viewBox="0 0 320 180" aria-label="日均成本随持有天数递减的曲线">
        <path
          d="M35 25 V145 H290"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M35 55 H290 M35 85 H290 M35 115 H290"
          fill="none"
          stroke="currentColor"
          opacity=".15"
        />
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="var(--signal)"
          strokeWidth="3.5"
        />
      </svg>
    );
  }
  const bridge = kind === 'bridge';
  const labels = bridge ? ['QEMU', 'OVS', 'QEMU'] : ['选题', '草稿', '审核'];
  return (
    <svg
      viewBox="0 0 320 180"
      aria-label={
        bridge ? 'Open vSwitch 连接虚拟节点' : '从选题到草稿再到审核的流程'
      }
    >
      <path
        d={bridge ? 'M62 115 V55 H258 V115' : 'M58 90 H258'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {labels.map((label, i) => (
        <g
          key={i}
          transform={`translate(${62 + i * 98} ${bridge ? (i === 1 ? 55 : 115) : 90})`}
        >
          <rect
            x="-31"
            y="-18"
            width="62"
            height="36"
            rx="3"
            fill="var(--surface-sunk)"
            stroke={i === 1 ? 'var(--signal)' : 'currentColor'}
            strokeWidth={i === 1 ? 2.5 : 1.5}
          />
          <text textAnchor="middle" y="4">
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function ProjectsView({ standalone = false }: { standalone?: boolean }) {
  const github = (
    <a
      className="github-profile"
      href="https://github.com/1205240810"
      target="_blank"
      rel="noreferrer"
    >
      <Code2 size={17} aria-hidden="true" />
      <span>
        {standalone ? (
          'GitHub / 1205240810'
        ) : (
          <>
            1205240810 <small>GitHub 主页与全部仓库</small>
          </>
        )}
      </span>
      <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
  return (
    <div className="projects-view">
      {standalone ? (
        <header className="ed-title">
          <h1>作品与源码</h1>
          {github}
        </header>
      ) : (
        github
      )}
      {standalone && (
        <fieldset className="project-display">
          <legend className="sr-only">作品配图</legend>
          <label>
            <input
              type="radio"
              name="project-view"
              value="cover"
              defaultChecked
            />
            <GalleryHorizontal size={16} aria-hidden="true" /> 插画
          </label>
          <label>
            <input type="radio" name="project-view" value="diagram" />
            <Network size={16} aria-hidden="true" /> 图解
          </label>
        </fieldset>
      )}
      <div className="project-list">
        {projects.map((project, index) => {
          const demo = WORKBENCH_PROJECTS.find(
            (item) => item.id === project.id,
          );
          const title = standalone && demo ? demo.title : project.title;
          const preview =
            '/workbench?project=' + encodeURIComponent(project.id) + '#lab';
          const cover = demo && '/art/folio/' + projectCovers[demo.kind];
          return (
            <article className="project-item" key={project.id}>
              {standalone && demo && (
                <div className="ed-figure">
                  <img
                    className="project-cover"
                    src={cover + '-480.webp'}
                    srcSet={
                      cover + '-480.webp 480w, ' + cover + '-960.webp 960w'
                    }
                    sizes="(max-width: 680px) 89vw, (max-width: 1060px) 42vw, 411px"
                    alt=""
                    width={480}
                    height={320}
                    loading={index < 2 ? 'eager' : 'lazy'}
                  />
                  <div className="project-diagram">
                    <ProjectFigure kind={demo.kind} />
                  </div>
                </div>
              )}
              <div className="ed-project-copy">
                <div className="project-meta">
                  <span>{demo?.category ?? project.language}</span>
                  <time dateTime={project.updatedAt}>
                    {project.updatedAt.slice(0, 10).replaceAll('-', '.')}
                  </time>
                </div>
                {standalone ? (
                  <h2>
                    {demo ? (
                      <a href={preview}>
                        {title}
                        <ArrowUpRight size={21} aria-hidden="true" />
                      </a>
                    ) : (
                      title
                    )}
                  </h2>
                ) : (
                  <h3>{title}</h3>
                )}
                <p>{project.description}</p>
                {standalone && demo && (
                  <small>{PROJECT_PRESENTATION[demo.kind].stack}</small>
                )}
              </div>
              <div className="project-actions">
                {standalone && demo && (
                  <a href={preview}>
                    在工作台试用<span className="sr-only">{title}</span>{' '}
                    <ArrowUpRight size={15} />
                  </a>
                )}
                {project.demoUrl && (
                  <a href={project.demoUrl} target="_blank" rel="noreferrer">
                    打开演示<span className="sr-only">{title}</span>{' '}
                    <ExternalLink size={13} />
                  </a>
                )}
                <a href={project.url} target="_blank" rel="noreferrer">
                  查看仓库<span className="sr-only">{title}</span>{' '}
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
