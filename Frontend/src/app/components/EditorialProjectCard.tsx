import { Link } from "react-router";
import type { Project } from "./data/projectsData";
import { ProjectVisual } from "./data/ProjectVisual";

function WheatSprig() {
  return <svg className="deck-wheat" viewBox="0 0 16 24" fill="none" aria-hidden="true">
    <path d="M11 22C5 16 5 8 9 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <g fill="currentColor">
      <ellipse cx="8.7" cy="3.1" rx="1.6" ry="3" transform="rotate(15 8.7 3.1)" />
      <ellipse cx="5" cy="7" rx="1.5" ry="3" transform="rotate(-32 5 7)" />
      <ellipse cx="10.3" cy="8.2" rx="1.5" ry="3" transform="rotate(48 10.3 8.2)" />
      <ellipse cx="4.5" cy="12.5" rx="1.5" ry="3" transform="rotate(-40 4.5 12.5)" />
      <ellipse cx="10.3" cy="13.4" rx="1.5" ry="3" transform="rotate(48 10.3 13.4)" />
      <ellipse cx="6.5" cy="17.8" rx="1.5" ry="3" transform="rotate(-48 6.5 17.8)" />
      <ellipse cx="12" cy="18.4" rx="1.5" ry="3" transform="rotate(40 12 18.4)" />
    </g>
  </svg>;
}

export default function EditorialProjectCard({ project, index, count, position, onSelect }: {
  project: Project;
  index: number;
  count: number;
  position: "active" | "previous" | "next";
  onSelect: () => void;
}) {
  const active = position === "active";
  return (
    <article data-interactive data-sound-surface className={`deck-card deck-${project.id}`} data-position={position}
      data-project={project.id} role="group" aria-roledescription="slide"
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
            <li className="deck-ranking"><WheatSprig /> #5 Productivity App <WheatSprig /></li>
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
      {!active && <button className="deck-select" onClick={onSelect} aria-label={`Show ${project.title}`}>
        <span>{project.coverTitle} <span aria-hidden="true">↗</span></span>
      </button>}
      </div>
    </article>
  );
}
