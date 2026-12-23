import { Suspense, lazy, useEffect } from "react";
import NotFound from "../features/undocumented/NotFound";
import { emit } from "../features/undocumented/events";
import { guideContextSlug } from "../features/undocumented/bitGuideRegistry";
import { Link, useParams } from "react-router";
import { PROJECTS_DATA, type ProjectSection } from "./data/projectsData";
import { PageHeading } from "./Editorial";
import { ProjectVisual } from "./data/ProjectVisual";
import { StoreBadge } from "./data/StoreBadge";
import { ProjectScreenshots } from "./data/ProjectScreenshots";

// Demonstrations load only on the project that uses them.
const demos = {
  notchako: lazy(() => import("./demos/NotchakoDemo")),
};

function DetailSection({ section }: { section: ProjectSection }) {
  return <div className="detail-section" data-bit-context={`project:section:${guideContextSlug(section.title)}`}>
    <h3>{section.title}</h3>
    <p>{section.body}</p>
    {section.items && <ul className="detail-highlights">
      {section.items.map(item => <li key={item}>{item}</li>)}
    </ul>}
  </div>;
}

export default function ProjectDetails() {
  const { id } = useParams();
  const project = PROJECTS_DATA.find((p) => p.id === id);
  useEffect(()=>{if(project)emit({type:"project",id:project.id});},[project]);
  if (!project) return <NotFound/>;
  const Demo = project.demo ? demos[project.demo] : null;
  const artwork = <ProjectVisual project={project} sizes="(min-width: 1568px) 1440px, 92vw" />;
  const lead = project.sections?.filter(section => section.lead) ?? [];
  const rest = project.sections?.filter(section => !section.lead) ?? [];
  return (
    <div className="container">
      <PageHeading
        number={String(PROJECTS_DATA.indexOf(project) + 1).padStart(2, "0")}
        label="Project notes"
        title={project.title}
        description={project.summary}
      />
      {Demo ? (
        <div className="detail-image detail-demo" data-bit-context="project:visual">
          {/* The static artwork stays in place until the demonstration has loaded. */}
          <Suspense fallback={artwork}><Demo /></Suspense>
        </div>
      ) : project.imageUrl?.startsWith("/") && (
        <div className="detail-image" data-bit-context="project:visual">{artwork}</div>
      )}
      <section className="project-overview section" data-bit-context="project:overview">
        <p className="eyebrow">Overview / Engineering notes<br /><span className="project-status">{project.status}</span></p>
        <div>
          <h2>Behind the build.</h2>
          <p>{project.fullSummary}</p>
          {lead.map(section => <DetailSection key={section.title} section={section} />)}
          <h3>Technical approach</h3>
          <ul className="detail-highlights" data-bit-context="project:technical">
            {project.highlights.map((h) => (
              <li key={h}>{h.trim()}</li>
            ))}
          </ul>
          {rest.map(section => <DetailSection key={section.title} section={section} />)}
          {project.screenshots && <ProjectScreenshots project={project} />}
          <div className="hero-actions" data-bit-context="project:links">
            {project.releaseUrl && <a className="button" href={project.releaseUrl} target="_blank" rel="noreferrer">{project.releaseLabel ?? "Get release"} ↗</a>}
            {project.documentationUrl && <a className="text-link" href={project.documentationUrl} target="_blank" rel="noreferrer">Read documentation ↗</a>}
            {project.relatedLinks?.map(link => <a key={link.href} className="text-link" href={link.href} target="_blank" rel="noreferrer">{link.label} ↗</a>)}
            {project.repoUrl && <a
              className="button primary"
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
            >
              {project.id === "redrum" ? "GitHub profile" : "View repository"} ↗
            </a>}
            <StoreBadge project={project} />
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
