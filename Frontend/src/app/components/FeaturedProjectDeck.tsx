import { useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import type { Project } from "./data/projectsData";
import { projectPosition } from "./data/projectDeck";
import { useProjectDeck } from "../hooks/useProjectDeck";
import EditorialProjectCard from "./EditorialProjectCard";
import ProjectDeckNavigation from "./ProjectDeckNavigation";

export default function FeaturedProjectDeck({ projects, allWorkLink = "/projects" }: { projects: Project[]; allWorkLink?: string }) {
  const instructionsId = useId();
  const { activeIndex, deckRef, select, move, onKeyDown, gestures } = useProjectDeck(
    projects.length, Math.max(0, projects.findIndex((project) => project.id === "notako")),
  );
  const previousProject = useRef(activeIndex);
  useEffect(() => {
    if (previousProject.current !== activeIndex) {
      document.dispatchEvent(new CustomEvent("bit:project", { detail: { id: projects[activeIndex]?.id, direction: activeIndex > previousProject.current ? 1 : -1 } }));
      previousProject.current = activeIndex;
    }
  }, [activeIndex, projects]);
  const active = projects[activeIndex];
  if (!active) return null;
  return (
    <div data-interactive className="project-deck" ref={deckRef} role="region" aria-roledescription="carousel"
      aria-label="Editorial Project Deck" aria-describedby={instructionsId} tabIndex={0} onKeyDown={onKeyDown}>
      <div className="deck-topline eyebrow"><span>THREE PRODUCTS. DIFFERENT PURPOSES.</span><Link className="text-link" to={allWorkLink}>ALL PROJECTS <span aria-hidden="true">↗</span></Link></div>
      <p id={instructionsId} className="sr-only">Use the left and right arrow keys, select a background card, or swipe horizontally to browse projects.</p>
      <div className="deck-stage" {...gestures}>
        <div className="bit-card-anchor" data-bit-anchor="card" aria-hidden="true"/>
        {projects.map((project, index) => <EditorialProjectCard key={project.id} project={project}
          index={index} count={projects.length} position={projectPosition(index, activeIndex, projects.length)} onSelect={() => select(index)} />)}
      </div>
      <ProjectDeckNavigation projects={projects} activeIndex={activeIndex} select={select} move={move} />
      <div className="deck-footnote">
        <p className="eyebrow">Explore a cover.<br /><span>Then go behind the build.</span></p>
        {/* Apple’s badge stays level and stationary, outside the transformed covers. */}
        <div className="deck-release-action">
          {active.appStoreUrl ? <a className="app-store-badge" href={active.appStoreUrl} target="_blank" rel="noreferrer" aria-label={`Download ${active.title} on the App Store`}>
            <img src="/projects/notako/app-store.svg" alt="Download on the App Store" width="120" height="40" />
          </a> : <span className="eyebrow">{active.status}</span>}
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{activeIndex + 1} of {projects.length}: {active.title}. {active.subtitle}.</p>
    </div>
  );
}
