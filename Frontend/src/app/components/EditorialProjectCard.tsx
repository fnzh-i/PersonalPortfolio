import { Link } from "react-router";
import type { Project } from "./data/projectsData";
import { ProjectVisual } from "./data/ProjectVisual";

import type { ProjectPosition } from "./data/projectDeck";

export default function EditorialProjectCard({ project, index, count, position, onSelect }: {
  project: Project;
  index: number;
  count: number;
  position: ProjectPosition;
  onSelect: () => void;
}) {
  const active = position === "active";
  const offstage = position === "offstage";
  return (
    <article data-interactive data-sound-surface className={`deck-card deck-${project.id}`} data-position={position}
      data-project={project.id} data-bit-context={active ? `project:card:${project.id}` : undefined} role="group" aria-roledescription="slide" inert={offstage} aria-hidden={offstage || undefined}
      aria-label={`${index + 1} of ${count}: ${project.title}`}>
      <div className="deck-card-surface">
      <div className="deck-card-content" inert={!active} aria-hidden={!active}>
        <header className="deck-card-header">
          <span>{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
          <span>{project.category}</span>
          <span aria-hidden="true">↗</span>
        </header>
        <ProjectVisual project={project} />
        <div className="deck-card-copy">
          <div className="deck-title-row">
            <h3>{project.coverTitle}</h3>
            <span className="deck-cover-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          </div>
          <p className="deck-subtitle">{project.subtitle}</p>
          {project.id === "notako" && <ul className="deck-recognition" aria-label="Notako recognition">
            <li>Made in the Philippines</li>
          </ul>}
          <p className="deck-description">{project.summary}</p>
          {project.tagline && <p className="deck-tagline">{project.tagline}</p>}
          <ul className="deck-technologies" aria-label="Technologies">
            {project.technologies.map((technology) => <li key={technology}>{technology}</li>)}
          </ul>
          <p className="deck-status"><span aria-hidden="true">●</span> {project.status}</p>
          <div className="deck-actions">
            <Link className="text-link" to={`/projects/${project.id}`} aria-label={`View ${project.title} project`}>View project <span aria-hidden="true">↗</span></Link>
            {project.repoUrl && <a className="text-link" href={project.repoUrl} target="_blank" rel="noreferrer">View source <span aria-hidden="true">↗</span></a>}
            {project.liveUrl && <a className="text-link" href={project.liveUrl} target="_blank" rel="noreferrer">Visit website <span aria-hidden="true">↗</span></a>}
            {project.releaseUrl && <a className="text-link" href={project.releaseUrl} target="_blank" rel="noreferrer">Get release <span aria-hidden="true">↗</span></a>}
          </div>
        </div>
      </div>
      {!active && !offstage && <button className="deck-select" onClick={onSelect} aria-label={`Show ${project.title}`}>
        <span>{project.coverTitle} <span aria-hidden="true">↗</span></span>
      </button>}
      </div>
    </article>
  );
}
