import { PROJECTS_DATA, type Project } from "./data/projectsData";
import FeaturedProjectDeck from "./FeaturedProjectDeck";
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
      <FeaturedProjectDeck projects={projects.filter((project) => project.featured)} />
    </section>
  );
}
export default FeaturedProjects;
