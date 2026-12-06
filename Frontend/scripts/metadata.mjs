import { readFile, mkdir, writeFile } from "node:fs/promises";
import { PROJECTS_DATA } from "../src/app/components/data/projectsData.ts";
const baseTitle = "Evert Matthew Matias - Full Stack Software Engineer";
const pages = [
  [
    "about",
    "About",
    "Meet Evert Matthew Matias, a Full Stack Software Engineer and Computer Science student based in the Philippines.",
  ],
  [
    "skills",
    "Skills",
    "Frontend, backend, mobile, and infrastructure capabilities of Evert Matthew Matias.",
  ],
  [
    "stack",
    "Stack",
    "The languages, frameworks, databases, and tools behind Evert Matthew Matias’s software projects.",
  ],
  [
    "projects",
    "Projects",
    "Explore Notako, MDT Mobile Integration, GLTCH, Redrum, and Huling Piraso by Evert Matthew Matias.",
  ],
  ...PROJECTS_DATA.map((project) => [
    `projects/${project.id}`,
    project.title,
    project.summary,
  ]),
];
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const template = await readFile("dist/index.html", "utf8");
for (const [path, title, description] of pages) {
  let html = template
    .replace(
      /<title>.*?<\/title>/,
      `<title>${escape(title)} — ${baseTitle}</title>`,
    )
    .replace(
      /(<meta\s+(?:name="(?:description|twitter:description)"|property="og:description")\s+content=")[^"]*/g,
      `$1${escape(description)}`,
    )
    .replace(
      /(<meta\s+(?:name="twitter:title"|property="og:title")\s+content=")[^"]*/g,
      `$1${escape(title)} — ${baseTitle}`,
    )
    .replace(
      /(<link rel="canonical" href=")[^"]*/,
      `$1https://fnsh.dev/${path}`,
    )
    .replace(
      /(<meta property="og:url" content=")[^"]*/g,
      `$1https://fnsh.dev/${path}`,
    );
  // Route-specific metadata is emitted at build time for link preview crawlers.
  const project = PROJECTS_DATA.find(
    (project) => `projects/${project.id}` === path,
  );
  if (project) {
    const structured = JSON.stringify({
      "@context": "https://schema.org",
      "@type": project.appStoreUrl ? "SoftwareApplication" : "SoftwareSourceCode",
      name: project.title,
      description: project.summary,
      url: `https://fnsh.dev/${path}`,
      ...(project.repoUrl && project.id !== "redrum" ? { codeRepository: project.repoUrl } : {}),
      ...(project.appStoreUrl ? { installUrl: project.appStoreUrl, operatingSystem: "iOS", applicationCategory: "ProductivityApplication" } : {}),
      ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
    }).replaceAll("<", "\\u003c");
    html = html.replace(
      "</head>",
      `<script type="application/ld+json">${structured}</script></head>`,
    );
  }
  await mkdir(`dist/${path}`, { recursive: true });
  await writeFile(`dist/${path}/index.html`, html);
}
console.log(`Generated metadata for ${pages.length} routes.`);
