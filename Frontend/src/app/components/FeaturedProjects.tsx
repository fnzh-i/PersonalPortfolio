import { PROJECTS_DATA, type Project } from "./data/projectsData";
import { ProjectCard } from "./data/ProjectCard";
import { SectionHeading } from "./Editorial";
export function FeaturedProjects({
  projects = PROJECTS_DATA,
  allWorkLink = "/projects",
}: {
  projects?: Project[];
  allWorkLink?: string;
}) {
  return (
    <section
      className="section"
      id="selected-work"
      data-scroll-label="Selected work"
      tabIndex={-1}
    >
      <SectionHeading
        number="01"
        label="Selected work"
        title="Built to do more."
        href={allWorkLink}
        link="All projects"
      />
      <div className="project-grid featured-grid">
        {projects
          .filter((p) => p.featured)
          .map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              prominent={index === 0}
            />
          ))}
      </div>
    </section>
  );
}
export default FeaturedProjects;
