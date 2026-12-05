import { Link } from "react-router";
import type { Project } from "./projectsData";
export const ProjectCard = ({
  project,
  index = 0,
  prominent = false,
}: {
  project: Project;
  index?: number;
  prominent?: boolean;
}) => (
  <article className={`project-card project-${project.id}`}>
    <Link
      className="project-image"
      to={`/projects/${project.id}`}
      aria-label={`Explore ${project.title}`}
    >
      {project.imageUrl?.startsWith("/") ? (
        <picture>
          <source
            srcSet={`${project.imageUrl.replace(".png", "-640.webp")} 640w, ${project.imageUrl.replace(".png", "-960.webp")} 960w, ${project.imageUrl.replace(".png", ".webp")} 1440w`}
            sizes={
              prominent
                ? "(min-width: 1568px) 840px, (min-width: 768px) 55vw, calc(100vw - 40px)"
                : "(min-width: 1568px) 704px, (min-width: 540px) calc(50vw - 60px), calc(100vw - 40px)"
            }
            type="image/webp"
          />
          <img
            src={project.imageUrl}
            alt={`${project.title} application screenshot`}
            width="1200"
            height="750"
            loading="lazy"
            decoding="async"
          />
        </picture>
      ) : (
        <div
          className="project-placeholder"
          aria-label="No project screenshot available"
        >
          <span aria-hidden="true">{"{ / }"}</span>
          <span>PYTHON / DATA EXTRACTION</span>
        </div>
      )}
      <span className="image-arrow" aria-hidden="true">
        ↗
      </span>
    </Link>
    <div className="project-caption">
      <p className="eyebrow">
        {String(index + 1).padStart(2, "0")} /{" "}
        {project.featured ? "Selected project" : "Developer utility"}
      </p>
      <h3>
        <Link to={`/projects/${project.id}`}>{project.title}</Link>
      </h3>
      <p>{project.summary}</p>
      <ul className="tool-list">
        {project.highlights.map((item) => (
          <li key={item}>{item.trim()}</li>
        ))}
      </ul>
      <div className="project-actions">
        <Link className="text-link" to={`/projects/${project.id}`}>
          Explore project ↗
        </Link>
        <a
          className="text-link"
          href={project.repoUrl}
          target="_blank"
          rel="noreferrer"
        >
          {project.id === "redrum" ? "GitHub profile" : "Repository"} ↗
        </a>
        {project.liveUrl && (
          <a
            className="text-link"
            href={project.liveUrl}
            target="_blank"
            rel="noreferrer"
          >
            Live site ↗
          </a>
        )}
      </div>
    </div>
  </article>
);
