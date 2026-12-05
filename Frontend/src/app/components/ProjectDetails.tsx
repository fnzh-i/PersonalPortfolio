import { Link, useParams } from "react-router";
import { PROJECTS_DATA } from "./data/projectsData";
import { PageHeading } from "./Editorial";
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
          <picture>
            <source
              srcSet={project.imageUrl.replace(".png", ".webp")}
              type="image/webp"
            />
            <img
              src={project.imageUrl}
              alt={`${project.title} application screenshot`}
              width="1440"
              height="900"
            />
          </picture>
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
          <div className="hero-actions">
            <a
              className="button primary"
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
            >
              {project.id === "redrum" ? "GitHub profile" : "View repository"} ↗
            </a>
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
