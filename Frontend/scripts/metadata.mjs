import { readFile, mkdir, writeFile } from "node:fs/promises";
import { SEO_PAGES, getPageSeo, getProjectStructuredData } from "../src/app/config/seo.ts";
const preview = process.env.VERCEL_ENV === "preview";
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const template = await readFile("dist/index.html", "utf8");
for (const page of SEO_PAGES) {
  const { title, description, canonical, image, imageAlt, imageWidth, imageHeight } = getPageSeo(page.path);
  const path = page.path.slice(1);
  let html = template
    .replace(
      /<title>.*?<\/title>/,
      `<title>${escape(title)}</title>`,
    )
    .replace(
      /(<meta\s+(?:name="(?:description|twitter:description)"|property="og:description")\s+content=")[^"]*/g,
      `$1${escape(description)}`,
    )
    .replace(
      /(<meta\s+(?:name="twitter:title"|property="og:title")\s+content=")[^"]*/g,
      `$1${escape(title)}`,
    )
    .replace(
      /(<link rel="canonical" href=")[^"]*/,
      `$1${canonical}`,
    )
    .replace(
      /(<meta property="og:url" content=")[^"]*/g,
      `$1${canonical}`,
    );
  html = html.replace(/(<meta\s+(?:property="og:image"|name="twitter:image")\s+content=")[^"]*/g, `$1${escape(image)}`)
    .replace(/(<meta\s+(?:property="og:image:alt"|name="twitter:image:alt")\s+content=")[^"]*/g, `$1${escape(imageAlt)}`);
  html = html.replace(/(<meta property="og:image:width" content=")[^"]*/g, `$1${imageWidth}`)
    .replace(/(<meta property="og:image:height" content=")[^"]*/g, `$1${imageHeight}`);
  if (preview) {
    html = html.replace("</head>", '<meta name="robots" content="noindex, nofollow" data-deployment="preview" /></head>');
  }
  // Route-specific metadata is emitted at build time for link preview crawlers.
  const project = getProjectStructuredData(page.path);
  if (project) {
    const structured = JSON.stringify(project).replaceAll("<", "\\u003c");
    html = html.replace(
      "</head>",
      `<script id="project-structured-data" type="application/ld+json">${structured}</script></head>`,
    );
  }
  await mkdir(`dist/${path}`, { recursive: true });
  await writeFile(`dist/${path}/index.html`, html);
}
await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SEO_PAGES.map(page => `  <url><loc>${getPageSeo(page.path).canonical}</loc></url>`).join("\n")}
</urlset>
`);
if (preview) await writeFile("dist/robots.txt", "User-agent: *\nDisallow: /\n");
console.log(`Generated metadata and sitemap for ${SEO_PAGES.length} routes (${preview ? "preview: noindex" : "production: indexable"}).`);

// Vercel serves this static fallback with HTTP 404, while React renders the same recovery UI.
const notFound = getPageSeo("/missing");
const fallback = template.replace(/<title>.*?<\/title>/, `<title>${escape(notFound.title)}</title>`)
  .replace("</head>", '<meta name="robots" content="noindex, follow" /></head>');
await writeFile("dist/404.html", fallback);
