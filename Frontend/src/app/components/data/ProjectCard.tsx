import { Link } from "react-router";
import type { Project } from "./projectsData";
import { ProjectVisual } from "./ProjectVisual";
import { storeBadge } from "./distribution";
export const ProjectCard = ({ project, index = 0, prominent = false }: {
  project: Project;
  index?: number;
  prominent?: boolean;
}) => (
  <article className={`project-card project-${project.id}`} data-bit-context={`project:card:${project.id}`}>
    <Link className="project-image" to={`/projects/${project.id}`} aria-label={`Explore ${project.title}`}>
      <ProjectVisual project={project} sizes={prominent
        ? "(min-width: 1568px) 840px, (min-width: 768px) 55vw, calc(100vw - 40px)"
        : "(min-width: 1568px) 704px, (min-width: 540px) calc(50vw - 60px), calc(100vw - 40px)"} />
      <span className="image-arrow" aria-hidden="true">↗</span>
    </Link>
    <div className="project-caption">
      <p className="eyebrow">{String(index + 1).padStart(2, "0")} / {project.category}</p>
      <h3><Link to={`/projects/${project.id}`}>{project.title}</Link></h3>
      <p className="eyebrow project-status">{project.status}</p>
      <p>{project.summary}</p>
      <ul className="tool-list">{project.highlights.map((item) => <li key={item}>{item.trim()}</li>)}</ul>
      <div className="project-actions">
        <Link className="text-link" to={`/projects/${project.id}`}>Explore project ↗</Link>
        {project.repoUrl && <a className="text-link" href={project.repoUrl} target="_blank" rel="noreferrer">
          {project.id === "redrum" ? "GitHub profile" : "Repository"} ↗
        </a>}
        {project.liveUrl && <a className="text-link" href={project.liveUrl} target="_blank" rel="noreferrer">Live site ↗</a>}
        {project.appStoreUrl && <a className="text-link" href={project.appStoreUrl} target="_blank" rel="noreferrer">{storeBadge(project)?.store} ↗</a>}
        {project.releaseUrl && <a className="text-link" href={project.releaseUrl} target="_blank" rel="noreferrer">Release ↗</a>}
      </div>
    </div>
  </article>
);
