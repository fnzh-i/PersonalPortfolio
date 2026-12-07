import { Link, useParams } from "react-router";
import { PROJECTS_DATA } from "./data/projectsData";
import { PageHeading } from "./Editorial";
import { ProjectVisual } from "./data/ProjectVisual";
export default function ProjectDetails() {
  const { id } = useParams();
  const project = PROJECTS_DATA.find((p) => p.id === id);
  if (!project)
    return (
      <div className="container">
        <PageHeading
          number="404"
          label="Project not found"
          title="This page is missing"
          description="The project may have moved. Browse the complete project index."
        />
        <Link className="button" to="/projects">
          All projects ↗
        </Link>
      </div>
    );
  return (
    <div className="container">
      <PageHeading
        number={String(PROJECTS_DATA.indexOf(project) + 1).padStart(2, "0")}
        label="Project notes"
        title={project.title}
        description={project.summary}
      />
      {project.imageUrl?.startsWith("/") && (
        <div className="detail-image">
          <ProjectVisual project={project} sizes="(min-width: 1568px) 1440px, 92vw" />
        </div>
      )}
      <section className="project-overview section">
        <p className="eyebrow">Overview / Engineering notes</p>
        <div>
          <h2>Behind the build.</h2>
          <p>{project.fullSummary}</p>
          <h3>Technical approach</h3>
          <ul className="detail-highlights">
            {project.highlights.map((h) => (
              <li key={h}>{h.trim()}</li>
            ))}
          </ul>
          {project.sections?.map(section => <div key={section.title} className="detail-section">
            <h3>{section.title}</h3>
            <p>{section.body}</p>
          </div>)}
          <div className="hero-actions">
            {project.releaseUrl && <a className="button" href={project.releaseUrl} target="_blank" rel="noreferrer">Get release ↗</a>}
            {project.documentationUrl && <a className="text-link" href={project.documentationUrl} target="_blank" rel="noreferrer">Read documentation ↗</a>}
            {project.repoUrl && <a
              className="button primary"
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
            >
              {project.id === "redrum" ? "GitHub profile" : "View repository"} ↗
            </a>}
            {project.appStoreUrl && <a className="app-store-badge" href={project.appStoreUrl} target="_blank" rel="noreferrer" aria-label={`Download ${project.title} on the App Store`}>
              <img src="/projects/notako/app-store.svg" alt="Download on the App Store" width="120" height="40" />
            </a>}
            {project.liveUrl && (
              <a
                className="button"
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
              >
                Visit live site ↗
              </a>
            )}
            <Link className="text-link" to="/projects">
              ← All work
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
