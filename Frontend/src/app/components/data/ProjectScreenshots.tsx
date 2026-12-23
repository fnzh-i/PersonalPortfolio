import type { Project } from "./projectsData";

export function ProjectScreenshots({ project }: { project: Project }) {
  if (!project.screenshots?.length) return null;
  return <div className="project-screenshots" data-bit-context="project:gallery">
    <h3>Screenshots</h3>
    <p>Rendered from {project.title}’s own interface with demo content.</p>
    <ul>
      {project.screenshots.map(shot => <li key={shot.src}>
        <figure>
          <img src={shot.src} srcSet={shot.srcSmall ? `${shot.srcSmall} ${shot.width / 2}w, ${shot.src} ${shot.width}w` : undefined}
            sizes="(min-width: 1100px) 420px, (min-width: 640px) 45vw, 92vw" alt={shot.alt}
            width={shot.width} height={shot.height} loading="lazy" decoding="async" />
          <figcaption>{shot.caption}</figcaption>
        </figure>
      </li>)}
    </ul>
  </div>;
}
