import type { Project } from "./projectsData";
import { storeBadge } from "./distribution";

export function StoreBadge({ project }: { project: Project }) {
  const badge = storeBadge(project);
  if (!badge) return null;
  return <a className="app-store-badge" data-store={project.software?.platform ?? "ios"} href={badge.href}
    target="_blank" rel="noreferrer" aria-label={badge.label}>
    <img src={badge.src} alt={badge.alt} width={badge.width} height={badge.height} />
  </a>;
}
