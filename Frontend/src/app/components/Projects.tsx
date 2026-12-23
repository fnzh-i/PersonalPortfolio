import { useState } from "react";
import { ProjectCard } from "./data/ProjectCard";
import { PROJECTS_DATA, type Project } from "./data/projectsData";
import { PageHeading } from "./Editorial";
export default function Projects({
  projectsList = PROJECTS_DATA,
}: {
  projectsList?: Project[];
}) {
  const [filter, setFilter] = useState<"all" | "featured" | "other">("all");
  const filtered = projectsList.filter(
    (p) =>
      filter === "all" || (filter === "featured" ? p.featured : !p.featured),
  );
  return (
    <div className="container">
      <PageHeading
        number="04"
        label="Project index"
        title="A selection of things built"
        description="Web experiences, connected applications, and practical tools. A look at the work and the thinking behind it."
      />
      <div className="project-filters" aria-label="Filter projects">
        {(["all", "featured", "other"] as const).map((tab) => (
          <button
            key={tab}
            aria-pressed={filter === tab}
            onClick={() => setFilter(tab)}
          >
            {tab === "all"
              ? "All work"
              : tab === "other"
                ? "Other projects"
                : "Featured"}{" "}
            <span>
              {projectsList
                .filter(
                  (p) =>
                    tab === "all" ||
                    (tab === "featured" ? p.featured : !p.featured),
                )
                .length.toString()
                .padStart(2, "0")}
            </span>
          </button>
        ))}
      </div>
      <section className="project-grid section" aria-label="Projects" data-bit-context="project-index">
        {filtered.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            index={projectsList.indexOf(project)}
          />
        ))}
        {filtered.length === 0 && <div><p>Nothing found. Even grep gave up.</p><p>No projects in this category.</p><button type="button" onClick={()=>setFilter("all")}>Return to all projects</button></div>}
      </section>
    </div>
  );
}
