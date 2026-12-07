export type Project = {
  id: string;
  title: string;
  coverTitle: string;
  subtitle: string;
  category: string;
  status: string;
  technologies: string[];
  summary: string;
  fullSummary: string;
  highlights: string[];
  repoUrl?: string;
  liveUrl?: string;
  appStoreUrl?: string;
  imageUrl: string;
  imageAlt: string;
  tagline?: string;
  iconUrl?: string;
  backgroundUrl?: string;
  releaseUrl?: string;
  documentationUrl?: string;
  sections?: { title: string; body: string }[];
  featured: boolean;
};

// Order also defines the featured deck. Homepage, archive, detail pages, and
// generated metadata share this source; only verified public actions are listed.
export const PROJECTS_DATA: Project[] = [
  {
    id: "notako",
    title: "Notako",
    coverTitle: "Notako",
    subtitle: "Smart Action Tracker",
    category: "Independent iOS app",
    status: "Available on the App Store",
    technologies: ["Swift", "SwiftUI", "SwiftData"],
    summary: "An independently developed iOS productivity app. Turn tasks, notes, and focus into small, rewarding wins.",
    fullSummary: "Notako brings tasks, notes, calendar, reminders, and voice memos together on your iPhone. Streaks, XP, and daily rewards make consistency feel rewarding, while on-device storage keeps personal work private. Independently designed and developed by Evert Matthew Matias; available on the App Store for iPhone and iPad.",
    highlights: ["Native SwiftUI interface and SwiftData models", "Tasks, notes, calendar, reminders, and voice memos", "On-device transcription and Home Screen widgets", "Streaks, XP, and daily rewards"],
    liveUrl: "https://notako-web.vercel.app",
    appStoreUrl: "https://apps.apple.com/ph/app/notako/id6806778468",
    imageUrl: "/projects/notako.png",
    imageAlt: "Notako’s iOS Tasks screen with daily progress and grouped tasks",
    tagline: "Make the grind feel like a game.",
    iconUrl: "/projects/notako/icon.webp",
    backgroundUrl: "/projects/notako/background.webp",
    featured: true,
  },
  {
    id: "notedbro",
    title: "NotedBro",
    coverTitle: "NotedBro",
    subtitle: "Context that carries forward",
    category: "Developer tools / Knowledge",
    status: "Open Source Release",
    technologies: ["Python", "Markdown", "Git"],
    summary: "A local toolkit for developers to keep connected notes and carry useful context between AI coding sessions.",
    fullSummary: "NotedBro saves useful session context as small, linked Markdown files. Developers can keep decisions and project knowledge alongside readable session summaries, with optional Obsidian graph and canvas views. Distributed as an MIT-licensed GitHub template and versioned release.",
    highlights: ["Python setup and migration scripts", "Markdown files for persistence; no application database", "Local instruction files and supported Claude Code / Cursor hooks", "Manual session filing for Codex and browser workflows", "Optional Obsidian graph and canvas views"],
    repoUrl: "https://github.com/fnzh-i/Notedbro",
    releaseUrl: "https://github.com/fnzh-i/Notedbro/releases/tag/v1.1.0",
    documentationUrl: "https://github.com/fnzh-i/Notedbro#readme",
    imageUrl: "/projects/notedbro.png",
    imageAlt: "NotedBro’s published example of connected notes in an optional Obsidian graph view",
    iconUrl: "/projects/notedbro/logo.webp",
    sections: [
      { title: "Problem & objective", body: "Useful decisions and context can get lost between coding sessions. The toolkit keeps concise, linked records that developers can inspect and supply to their next session." },
      { title: "My contribution", body: "Independent development of the toolkit, setup and migration workflows, session filing scripts, documentation, and GitHub release maintenance." },
      { title: "Engineering challenges", body: "Setup must preserve existing configuration and customized files. Migration checks use historical checksums, while session filing guards against duplicate delivery from supported hooks." },
      { title: "Release & availability", body: "Public v1.1.0 release and GitHub template under the MIT license. Setup uses Git and Python 3.9 or later. macOS is the primary platform; portable workflows are tested on macOS and Linux. Automatic remote upgrade installation remains incomplete." },
    ],
    featured: true,
  },
  {
    id: "dolphub",
    title: "Dolphub",
    coverTitle: "Dolphub",
    subtitle: "One link. Every project.",
    category: "Student portfolios / Web",
    status: "Live Product",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL"],
    summary: "A portfolio platform for PCU tech students to publish projects, share one public page, and discover opportunities.",
    fullSummary: "Dolphub gives PCU IT, Computer Science, and Computer Engineering students a shareable portfolio at a permanent public handle. Students manage project images and links, while visitors discover practical work. The working platform also includes project stars and admin-published opportunities.",
    highlights: ["Next.js App Router, React, TypeScript, and Tailwind CSS", "Typed server actions backed by a shared service layer", "Neon PostgreSQL and Drizzle ORM", "Cloudflare R2 image storage with server-side image validation", "Email-link sign-in through Resend and optional Google sign-in", "Vercel hosting and cached public profile loaders"],
    liveUrl: "https://dolphub.tech",
    repoUrl: "https://github.com/dyeyyyccc/dolphub",
    imageUrl: "/projects/dolphub.png",
    imageAlt: "Dolphub’s live homepage introducing public portfolios for PCU tech students",
    iconUrl: "/projects/dolphub/logo.svg",
    sections: [
      { title: "Problem & objective", body: "Student projects need a clear, lasting place to be discovered. Dolphub brings projects, images, and contact links together on one public page for classmates, employers, and collaborators." },
      { title: "My contribution", body: "Frontend pages and components, public portfolio and showcase layouts, dashboard interfaces, and browser image preparation. Repository history also records my photo preview and crop editor, project-star controls, dashboard activity, and profile-view analytics work. Backend ownership is shared with a collaborator." },
      { title: "Engineering challenges", body: "Phone-friendly image uploads need to fit platform request limits. Browser image preparation, a preview and crop editor, server validation, and typed action results keep that flow usable and consistent." },
      { title: "Release & availability", body: "The public website is available at dolphub.tech, hosted on Vercel. Student sign-in is restricted to configured PCU email domains. Production services use Neon, Cloudflare R2, and Resend. A community feed and newsletter delivery are not included in the shipped functionality described here." },
    ],
    featured: true,
  },
  {
    id: "mdt_mobile_integration",
    title: "MDT Mobile Integration",
    coverTitle: "MDT",
    subtitle: "Mobile Integration",
    category: "Mobile / Backend systems",
    status: "In development",
    technologies: ["Kotlin", "Laravel 11", "REST APIs", "Retrofit"],
    summary: "Connecting field officers to civilian records through an Android client and an authenticated Laravel API.",
    fullSummary: "This platform optimizes civilian data management by bridging a Laravel API with an Android mobile client. The interface helps field officers access civilian, vehicle, and incident information. API integration and the mobile interface remain in development.",
    highlights: ["Laravel 11 (PHP 8.2+)", "Docker & Docker Compose (MariaDB, PHP-FPM, Vite)", "RESTful API with Laravel Sanctum Authentication", "Retrofit (Android/Kotlin)"],
    repoUrl: "https://github.com/fnzh-i/MDT-Mobile-Integration",
    imageUrl: "/projects/mdt_mobile_integration.png",
    imageAlt: "MDT’s Laravel administration dashboard with civilian and vehicle record tools",
    featured: false,
  },
  {
    id: "gltch",
    title: "GLTCH",
    coverTitle: "GLTCH",
    subtitle: "Festival meets interface",
    category: "Interactive web / E-commerce",
    status: "Frontend prototype",
    technologies: ["React", "TypeScript", "Tailwind CSS", "Motion"],
    summary: "A festival campaign with a filterable event schedule, interactive motion, and a three-step ticket checkout.",
    fullSummary: "A dynamic, multi-step e-commerce and festival campaign frontend. It replaces cluttered festival layouts with a track-filterable event schedule and a three-step checkout wizard. Built with React and Vite, Tailwind CSS, and Motion; the checkout is a frontend prototype.",
    highlights: ["React + TypeScript / Vite", "Motion animations and CSS glitch effects", "Tailwind CSS / brutalist dark interface", "Track-filterable schedule and three-step ticket checkout"],
    repoUrl: "https://github.com/fnzh-i/GLTCH",
    imageUrl: "/projects/gltch.png",
    imageAlt: "GLTCH’s dark festival website with venue details and a green ticket call to action",
    featured: false,
  },
  {
    id: "huling-piraso",
    title: "Huling Piraso",
    coverTitle: "Huling Piraso",
    subtitle: "Who gets the last piece?",
    category: "Interactive web / Privacy",
    status: "Educational prototype",
    technologies: ["React", "TypeScript", "Web Crypto", "Node.js"],
    summary: "A two-player game that compares hunger privately to decide who gets the last piece of food.",
    fullSummary: "Players join a private room, compare verification codes, and lock in their hunger scores. A garbled comparison circuit and oblivious transfer reveal only the winner or a tie. This educational semi-honest prototype is not audited for malicious participants or high-stakes use. Its group-round experiment is in beta. The source repository is private; no public demo is currently linked.",
    highlights: ["React + TypeScript interface with a Node.js relay", "Web Crypto / ECDH and AES-GCM", "Garbled comparison circuit and oblivious transfer", "Private rooms and a visible protocol computation trace"],
    imageUrl: "/projects/huling-piraso.png",
    imageAlt: "Huling Piraso’s game homepage and private hunger comparison options",
    featured: false,
  },
  {
    id: "redrum",
    title: "Redrum",
    coverTitle: "Redrum",
    subtitle: "A live digital identity",
    category: "Personal web",
    status: "Public website",
    technologies: ["JavaScript", "Lanyard REST API"],
    summary: "Redrum is a publicly hosted personal website that serves as a dynamic digital identity.",
    fullSummary: "By integrating the Lanyard REST API, it showcases real-time Discord presence data, providing visitors with an interactive and engaging experience.",
    highlights: ["Vanilla JS DOM Manipulation", "Lanyard REST API", "No-Backend Architecture"],
    repoUrl: "https://github.com/fnzh-i",
    liveUrl: "https://www.redrum.top",
    imageUrl: "/projects/redrum.png",
    imageAlt: "Redrum’s personal website and live Discord presence interface",
    featured: false,
  },
];
