import { projectImageSize, type Project } from "./projectsData";

export function ProjectVisual({ project, sizes = "(min-width: 1100px) 680px, 90vw" }: {
  project: Project;
  sizes?: string;
}) {
  const { width, height } = projectImageSize(project);
  return (
    <div className={`project-visual visual-${project.id}`}>
      {project.backgroundUrl && (
        <img className="project-cover-background" src={project.backgroundUrl}
          srcSet={`${project.backgroundUrl.replace(".webp", "-640.webp")} 640w, ${project.backgroundUrl.replace(".webp", "-960.webp")} 960w, ${project.backgroundUrl} 1440w`}
          sizes={sizes} alt="" width="1440" height="960" loading="lazy" decoding="async" />
      )}
      {project.iconUrl && (
        <img className="project-cover-icon" src={project.iconUrl}
          alt={`${project.title} app icon`} width="64" height="64" loading="lazy" />
      )}
      <picture className="project-cover-screen">
        <source
          srcSet={`${project.imageUrl.replace(".png", "-640.webp")} 640w, ${project.imageUrl.replace(".png", "-960.webp")} 960w, ${project.imageUrl.replace(".png", ".webp")} 1440w`}
          sizes={project.backgroundUrl ? "240px" : sizes} type="image/webp" />
        <img src={project.imageUrl} alt={project.imageAlt} width={width}
          height={height} loading="lazy" decoding="async" draggable={false} />
      </picture>
    </div>
  );
}
