import { PROJECTS_DATA, projectImageSize } from "../components/data/projectsData.ts";

export const SITE_ORIGIN = "https://fnsh.dev";
export const OWNER_NAME = "Evert Matthew Matias";
export const HOME_TITLE = `${OWNER_NAME} — Full Stack Software Engineer`;
export const HOME_DESCRIPTION = "I'm Evert Matthew Matias, a full-stack software engineer based in Makati, Philippines. I build modern web applications, native Apple apps, developer tools, and reliable backend systems.";

// Shared by the static build and client navigation so crawlers and visitors agree.
export const SEO_PAGES = [
  { path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION },
  { path: "/about", title: `About — ${OWNER_NAME}`, description: "Meet Evert Matthew Matias, a Full Stack Software Engineer and Computer Science student based in the Philippines." },
  { path: "/skills", title: `Technical Capabilities — ${OWNER_NAME}`, description: "Frontend, backend, native iOS and macOS, and infrastructure capabilities of Evert Matthew Matias." },
  { path: "/stack", title: `Technology Stack — ${OWNER_NAME}`, description: "The languages, frameworks, databases, and tools behind Evert Matthew Matias’s software projects." },
  { path: "/projects", title: `Projects — ${OWNER_NAME}`, description: `Explore ${PROJECTS_DATA.map(project => project.title).join(", ")} by ${OWNER_NAME}.` },
  ...PROJECTS_DATA.map(project => ({
    path: `/projects/${project.id}`,
    title: project.seoTitle ?? `${project.title} | ${OWNER_NAME}`,
    description: project.seoDescription ?? project.summary,
  })),
];

export function getPageSeo(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const page = SEO_PAGES.find(page => page.path === path);
  const project = PROJECTS_DATA.find(project => `/projects/${project.id}` === path);
  return {
    ...(page ?? { path, title: `Page not found — ${OWNER_NAME}`, description: "This portfolio page could not be found. Explore the projects and technical capabilities of Evert Matthew Matias." }),
    canonical: `${SITE_ORIGIN}${path}`,
    indexable: Boolean(page),
    image: `${SITE_ORIGIN}${project?.imageUrl ?? "/images/social-preview.png"}`,
    imageAlt: project?.imageAlt ?? "FN.SH — Evert Matthew Matias. Full Stack Software Engineer.",
    imageWidth: project ? projectImageSize(project).width : 1200,
    imageHeight: project ? projectImageSize(project).height : 630,
  };
}

export function getProjectStructuredData(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const project = PROJECTS_DATA.find(project => `/projects/${project.id}` === path);
  if (!project) return null;
  const schemaType = project.schemaType ?? (project.software || project.appStoreUrl ? "SoftwareApplication" : "CreativeWork");
  const shippedSoftware = project.releaseState === "released" && schemaType === "SoftwareApplication";
  return {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: project.title,
    description: project.seoDescription ?? project.summary,
    url: `${SITE_ORIGIN}${path}`,
    image: `${SITE_ORIGIN}${project.imageUrl}`,
    ...(project.repoUrl && schemaType === "SoftwareSourceCode" ? { codeRepository: project.repoUrl } : {}),
    ...(shippedSoftware && project.software ? {
      operatingSystem: project.software.operatingSystem,
      applicationCategory: project.software.applicationCategory,
      ...(project.software.version ? { softwareVersion: project.software.version } : {}),
      ...(project.software.downloadUrl ? { downloadUrl: project.software.downloadUrl } : {}),
      author: { "@type": "Person", name: OWNER_NAME, url: `${SITE_ORIGIN}/` },
    } : {}),
    ...(shippedSoftware && project.appStoreUrl ? { installUrl: project.appStoreUrl } : {}),
    ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
  };
}
