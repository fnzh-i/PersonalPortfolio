import { PROJECTS_DATA, type Project } from "./data/projectsData";
import FeaturedProjectDeck from "./FeaturedProjectDeck";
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
      <header className="section-heading work-heading">
        <div>
          <p className="eyebrow">02 / SELECTED WORK</p>
          <h2>Built. Shipped. In use.</h2>
          <p className="work-description">Independent software products, engineered from concept to release.</p>
        </div>
      </header>
      <FeaturedProjectDeck allWorkLink={allWorkLink} projects={projects.filter((project) => project.featured)} />
    </section>
  );
}
export default FeaturedProjects;
