import type { Expression } from "../../components/mascot/bitEngine.ts";
import { PROJECTS_DATA, type Project } from "../../components/data/projectsData.ts";
import { capabilities, stackCategories } from "../../components/data/capabilities.ts";

export type GuideContext = {
  /** Stable semantic marker; combine with pathname when tracking a visit. */
  id: string;
  overview: string;
  detail: string;
  expression: Expression;
  /** Optional internal case-study/page link, never an unverified release URL. */
  href?: string;
  /** Fine-grained contexts are available on explicit request, not autoplay. */
  automatic?: boolean;
};

export const guideContextSlug = (value: string) =>
  value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const context = (id: string, overview: string, detail: string, expression: Expression,
  href?: string, automatic = true): GuideContext => ({ id, overview, detail, expression, href, automatic });

const shared = {
  contact: context("contact", "Ready to build something together?", "This is Evert’s contact section. Use the email or professional links to discuss a project, opportunity, or technical challenge.", "happy"),
  footer: context("footer", "You made it to the end!", "The footer has links to the main portfolio pages and a shortcut back to the top.", "proud", "/"),
};

const major = {
  intro: context("intro", "Hey! I’m BIT. Let me show you around FN.SH.", "This is Evert Matthew Matias’s portfolio: modern web applications, native Apple apps, developer tooling and backend systems.", "happy", "/about"),
  "selected-work": context("selected-work", "Here’s what has been built. Let’s take a look.", "The featured deck brings together public releases, open-source systems and ongoing engineering work. Each project has its own case study and availability details.", "proud", "/projects"),
  capabilities: context("capabilities", "From pixels to protocols. This is the whole stack.", "These capabilities cover frontend development, backend APIs, native Apple apps, and data and infrastructure. The project links show practical examples.", "coding", "/skills"),
  "github-activity": context("github-activity", "This is the development activity section.", "The panel uses available public GitHub activity and repository data. Missing information is marked unavailable; repository language counts do not measure proficiency.", "focused"),
  experience: context("experience", "Always building, always learning.", "See Evert’s software development experience, IT training and ongoing Computer Science studies.", "thinking", "/about"),
  "about-me": context("about-me", "Curiosity is where the work begins.", "Evert is a self-taught engineer and Computer Science student in the Philippines. He is interested in understanding how complete software systems work.", "curious", "/about"),
  profile: context("profile", "Meet the person behind FN.SH.", "Evert’s approach draws from lightweight, resilient interfaces, APIs, databases, native applications and release engineering.", "happy"),
  "engineering-principles": context("engineering-principles", "Good engineering is more than making things work.", "The approach combines responsive interfaces, clear API contracts, thoughtful data organization, testing and performance review.", "focused"),
  stack: context("stack", "Tools for each layer of the system.", "The toolkit covers languages, frameworks, databases, infrastructure, development tooling and engineering practices.", "coding"),
  "project-index": context("project-index", "Pick a project. There’s a story behind each one.", "Filter featured or other projects, then open a case study for the implementation notes, release status and available public links.", "curious"),
  "not-found": context("not-found", "Well… this isn't in the documentation.", "This page or project does not exist. Return to the portfolio to find the available pages.", "confused", "/"),
};

const headers: Record<string, GuideContext> = {
  "/about": context("page-heading", "Let me introduce Evert, the builder behind FN.SH.", "Explore his software engineering background, practical experience and ongoing studies.", "happy"),
  "/skills": context("page-heading", "Ideas into working systems. Here’s how.", "Explore the technical capabilities, concrete project examples and engineering approach behind FN.SH.", "coding"),
  "/stack": context("page-heading", "Welcome to the working toolkit.", "Explore the languages, frameworks, infrastructure, development tools and engineering practices used across the application lifecycle.", "coding"),
  "/projects": context("page-heading", "Welcome to the project index.", "Compare work from public releases through educational prototypes and ongoing projects. Availability is specified on each card.", "proud"),
};

const experienceRows: Record<string, GuideContext> = {
  crowdsource: context("experience:crowdsource", "Automation, data and careful verification.", "During IT Automation training at Crowdsource Innovative Solutions Inc., Evert supported web interfaces, database queries and workflow automation, tested scoped staging changes and documented results.", "focused", undefined, false),
  alphaexplora: context("experience:alphaexplora", "Learning full-stack work in practice.", "At AlphaExplora, Evert trained in full-stack development with mentorship and exposure to industry workflows and the IT delivery lifecycle.", "curious", undefined, false),
  fullstack: context("experience:fullstack", "Turning ideas into connected products.", "Evert’s ongoing full-stack work includes web products, APIs and database-driven client software solutions.", "coding", undefined, false),
  education: context("experience:education", "Theory meets practical engineering.", "Evert is pursuing a BS in Computer Science at Philippine Christian University–Manila, connecting academic theory with practical software development.", "thinking", undefined, false),
};

const projectIntros: Record<string, { overview: string; behind: string; technical: string; expression: Expression }> = {
  notchako: { overview: "Meet Notchako, my fellow rounded rectangle. A native macOS notch workspace.", behind: "The idea: make the space around the MacBook camera useful without taking over the desktop.", technical: "SwiftUI, AppKit and signed local communication keep the notch workspace native.", expression: "wink" },
  notako: { overview: "Notako brings tasks, notes and focus together in a rewarding iOS app.", behind: "The idea is to make planning rewarding without adding friction.", technical: "SwiftUI and SwiftData support tasks, notes, reminders and local persistence.", expression: "happy" },
  "fnz-swarm": { overview: "FNZ-Swarm coordinates coding work with guardrails, not unlimited agents.", behind: "More workers do not automatically mean better work. Verification and recoverability matter.", technical: "Python tools separate scheduling, consent, lifecycle tracking and recovery.", expression: "coding" },
  "tbp-ph": { overview: "TBP PH’s multilingual public site is live. Its CMS is not deployed yet.", behind: "The public site keeps tourism stories and community events coherent across languages.", technical: "Next.js routing aligns the English root, localized routes and crawler-facing signals.", expression: "proud" },
  notedbro: { overview: "NotedBro keeps useful coding context in linked, local Markdown notes.", behind: "Useful session decisions should survive the next coding session.", technical: "Python setup and migration scripts preserve local Markdown notes and existing configuration.", expression: "thinking" },
  fnzracer: { overview: "FNZRacer explores simulated motorcycle tuning. It's still in development.", behind: "The experiment links a desktop dyno bay to a phone-sized ECU interface using estimated telemetry.", technical: "Node.js and Socket.IO connect simulated tuning rooms and browser interfaces.", expression: "curious" },
  yapako: { overview: "Yapako explores on-device meeting notes and consent. Still in development.", behind: "The goal is useful meeting notes with recoverable local sessions and explicit capture consent.", technical: "SwiftUI, Core Audio and local transcription experiments form the proposed workflow.", expression: "focused" },
  matako: { overview: "Matako is an in-development experiment in local webcam gaze estimation.", behind: "The experiment uses a conventional webcam and local calibration, not biometric authentication.", technical: "Vision and AVFoundation support experimental webcam gaze estimation.", expression: "curious" },
  thocci: { overview: "Thocci is an existing open-source utility; this is in-development contribution work.", behind: "The contribution explores opt-in floating keyboard controls without replacing established defaults.", technical: "Rust and JavaScript support the floating keyboard and input-broker safeguards.", expression: "coding" },
  "huling-piraso": { overview: "Who gets the last piece? An educational prototype explores private comparison.", behind: "The prototype makes privacy-preserving comparison understandable through a playful game.", technical: "Web Crypto and a comparison circuit support the educational privacy experiment.", expression: "happy" },
  dolphub: { overview: "Dolphub is a live, collaborative student portfolio platform.", behind: "Students can share one public portfolio instead of scattering project links.", technical: "Next.js, PostgreSQL and image preparation support public profiles and project uploads.", expression: "proud" },
  mdt_mobile_integration: { overview: "MDT connects an Android client and authenticated Laravel API, still in development.", behind: "The Android interface is designed for civilian, vehicle and incident information workflows.", technical: "Kotlin and Retrofit connect the mobile interface to a Laravel REST API.", expression: "focused" },
  gltch: { overview: "GLTCH experiments with festival interfaces and prototype ticket checkout.", behind: "The frontend explores clearer festival discovery with a filterable schedule.", technical: "React and Motion support the interactive schedule and prototype checkout interface.", expression: "excited" },
  redrum: { overview: "Redrum is a public digital identity with Discord presence integration.", behind: "The website presents a personal digital identity with live Discord presence.", technical: "Vanilla JavaScript and the Lanyard API drive the presence interface.", expression: "curious" },
};

const normalizePath = (pathname: string) => {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path.startsWith("/") ? path : "/";
};
const projectFromRoute = (path: string) => {
  const match = /^\/projects\/([^/]+)$/.exec(path);
  return match ? PROJECTS_DATA.find(project => project.id === match[1]) : undefined;
};
const projectContext = (project: Project, id: string, automatic = true) => {
  const intro = projectIntros[project.id];
  return context(id, intro?.overview ?? project.summary, project.fullSummary,
    intro?.expression ?? "curious", `/projects/${project.id}`, automatic);
};
const isLab = (path: string) => path === "/__bit" || path === "/__fluid";

export function routeGuideContext(pathname: string): GuideContext | null {
  const path = normalizePath(pathname);
  if (isLab(path)) return null;
  if (path === "/") return major.intro;
  if (Object.prototype.hasOwnProperty.call(headers, path)) return headers[path];
  const project = projectFromRoute(path);
  return project ? projectContext(project, "page-heading") : major["not-found"];
}

export function resolveGuideContext(pathname: string, contextId: string): GuideContext | null {
  const path = normalizePath(pathname);
  const route = routeGuideContext(pathname);
  if (!route) return null;
  if (contextId === "contact" || contextId === "footer") return shared[contextId];
  if (contextId === route.id) return route;

  const project = projectFromRoute(path);
  if (project) {
    if (contextId === "project:visual" && (project.demo || project.imageUrl.startsWith("/"))) return context(contextId,
      project.demo ? "Explore the interactive " + project.title + " demonstration." : "Here’s a closer look at " + project.title + ".",
      project.demo ? "This is a website demonstration of the interface, not the installed application." : project.imageAlt, "curious", undefined, true);
    if (contextId === "project:gallery" && project.screenshots?.length) return context(contextId,
      "These screenshots show the interface with demonstration content.",
      "The individual captions describe what each screenshot represents.", "curious", undefined, true);
    if (contextId === "project:links") return context(contextId,
      ["in-development","prototype","contribution"].includes(project.releaseState ?? "") ? "Check the project’s current status before looking for a release." : "The available public links and release information are here.",
      project.status + ". Only the links actually shown on this page are available from this guide.", "focused", "/projects", true);
    const intro = projectIntros[project.id];
    if (contextId === "project:overview") return context(contextId,
      intro?.behind ?? project.summary, project.fullSummary, intro?.expression ?? "curious");
    if (contextId === "project:technical") return context(contextId,
      intro?.technical ?? "Here’s how this project is built.",
      `${project.title} uses ${project.technologies.join(", ")}. ${project.highlights.slice(0, 2).join(". ")}.`,
      "coding");
    if (contextId.startsWith("project:section:")) {
      const section = project.sections?.find(item => `project:section:${guideContextSlug(item.title)}` === contextId);
      if (!section) return null;
      return context(contextId, `${project.title}: ${section.title}.`, section.body,
        /verification|limitations|challenges/i.test(section.title) ? "focused" : "thinking");
    }
    return null;
  }

  const allowedMajor = path === "/" ? ["intro", "selected-work", "capabilities", "github-activity", "experience", "about-me"]
    : path === "/about" ? ["profile", "capabilities", "experience"]
    : path === "/skills" ? ["capabilities", "engineering-principles"]
    : path === "/stack" ? ["stack"]
    : path === "/projects" ? ["project-index"] : [];
  if (allowedMajor.includes(contextId)) return major[contextId as keyof typeof major];

  if (allowedMajor.includes("capabilities") && contextId.startsWith("capability:")) {
    const item = capabilities.find(value => `capability:${guideContextSlug(value.title)}` === contextId);
    if (item) return context(contextId, item.title + ".", item.description + " Tools include " + item.tools.join(", ") + ".", "coding", item.href, false);
  }
  if (path === "/stack" && contextId.startsWith("stack:")) {
    const item = stackCategories.find(value => `stack:${guideContextSlug(value.title)}` === contextId);
    if (item) return context(contextId, `Toolkit: ${item.title}.`, item.items.join(", ") + ".", "thinking", undefined, false);
  }
  if (allowedMajor.includes("experience") && contextId.startsWith("experience:")) {
    const key = contextId.slice("experience:".length);
    return Object.prototype.hasOwnProperty.call(experienceRows, key) ? experienceRows[key] : null;
  }
  if ((path === "/" || path === "/projects") && contextId.startsWith("project:card:")) {
    const item = PROJECTS_DATA.find(value => value.id === contextId.slice("project:card:".length) && (path !== "/" || value.featured));
    return item ? projectContext(item, contextId, false) : null;
  }

  return null;
}
