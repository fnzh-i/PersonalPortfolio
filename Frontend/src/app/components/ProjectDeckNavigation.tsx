import type { Project } from "./data/projectsData";

export default function ProjectDeckNavigation({ projects, activeIndex, select, move }: {
  projects: Project[];
  activeIndex: number;
  select: (index: number) => void;
  move: (direction: number) => void;
}) {
  return (
    <nav className="deck-navigation" aria-label="Project deck navigation">
      <button className="deck-arrow" onClick={() => move(-1)} aria-label="Previous project">←</button>
      <ol className="deck-indicators">
        {projects.map((project, index) => <li key={project.id}>
          <button aria-label={`Select project ${index + 1}: ${project.title}`}
            aria-current={index === activeIndex ? "true" : undefined} onClick={() => select(index)}>
            <span>{String(index + 1).padStart(2, "0")}</span><i aria-hidden="true" />
          </button>
        </li>)}
      </ol>
      <span className="deck-counter" aria-hidden="true">{String(activeIndex + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
      <button className="deck-arrow" onClick={() => move(1)} aria-label="Next project">→</button>
    </nav>
  );
}
