import FluidText from "./fluid/FluidText";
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
      <header className="section-heading work-heading bit-work-heading">
        <div className="bit-work-anchor" data-bit-anchor="selected-work-home" aria-hidden="true"/>
        <div>
          <FluidText as="p" mode="block" className="eyebrow">02 / SELECTED WORK</FluidText>
          <FluidText as="h2" mode="word">Built. Shipped. In use.</FluidText>
          <FluidText as="p" mode="line" className="work-description">Independent software products, engineered from concept to release.</FluidText>
        </div>
      </header>
      <FeaturedProjectDeck allWorkLink={allWorkLink} projects={projects.filter((project) => project.featured)} />
    </section>
  );
}
export default FeaturedProjects;
