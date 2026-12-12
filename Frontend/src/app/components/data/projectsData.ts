export type AppPlatform = "ios" | "macos";

/** One case-study block. `items` renders as a list; `lead` places it before Technical approach. */
export type ProjectSection = { title: string; body: string; items?: string[]; lead?: boolean };

/** Native distribution details shared by badges and structured data. */
export type SoftwareRelease = {
  platform: AppPlatform;
  operatingSystem: string;
  applicationCategory: string;
  version?: string;
  downloadUrl?: string;
};

export type ProjectScreenshot = { src: string; srcSmall?: string; alt: string; caption: string; width: number; height: number };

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
  /** Only a verified public store listing. Its platform comes from `software`. */
  appStoreUrl?: string;
  imageUrl: string;
  imageAlt: string;
  /** Intrinsic artwork size; defaults to 1440 × 900. */
  imageWidth?: number;
  imageHeight?: number;
  tagline?: string;
  iconUrl?: string;
  backgroundUrl?: string;
  releaseUrl?: string;
  releaseLabel?: string;
  documentationUrl?: string;
  software?: SoftwareRelease;
  screenshots?: ProjectScreenshot[];
  /** Optional lazy-loaded interactive demonstration on the project page. */
  demo?: "notchako";
  seoTitle?: string;
  seoDescription?: string;
  sections?: ProjectSection[];
  featured: boolean;
};

export const DEFAULT_IMAGE_SIZE = { width: 1440, height: 900 } as const;
export const projectImageSize = (project: Project) => ({
  width: project.imageWidth ?? DEFAULT_IMAGE_SIZE.width,
  height: project.imageHeight ?? DEFAULT_IMAGE_SIZE.height,
});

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
    imageWidth: 662,
    imageHeight: 1440,
    tagline: "Make the grind feel like a game.",
    iconUrl: "/projects/notako/icon.webp",
    backgroundUrl: "/projects/notako/background.webp",
    software: { platform: "ios", operatingSystem: "iOS", applicationCategory: "ProductivityApplication" },
    seoTitle: "Notako — Smart Action Tracker | Evert Matthew Matias",
    featured: true,
  },
  {
    id: "notchako",
    title: "Notchako",
    coverTitle: "Notchako",
    subtitle: "Unbothered Notch",
    category: "Independent macOS app",
    status: "v1.0.0 · Released on GitHub",
    technologies: ["Swift", "SwiftUI", "AppKit"],
    summary: "A lightweight, customizable Dynamic Island for macOS. Native utilities, fluid interactions, and a more useful notch.",
    fullSummary: "Notchako: Unbothered Notch turns the MacBook notch into a small, customizable workspace. Hover over it and the notch flows open into widgets you arrange yourself: a clock, Now Playing, calendar, notes, and app shortcuts. Files dropped on the notch stay on a persistent shelf, ready to open, drag back out, or send with AirDrop. Built natively in Swift, SwiftUI, and AppKit, with no web views, accounts, analytics, or tracking. Independently designed and developed by Evert Matthew Matias.",
    highlights: [
      "Swift and SwiftUI views hosted in a borderless, non-activating AppKit NSPanel above the menu bar",
      "Event-driven updates: global and local mouse monitors for hover, IOKit power-source notifications for battery, and screen-change notifications for repositioning",
      "A custom animatable notch shape that interpolates width, height, corners, and its bridge together, with keyframed squash and stretch",
      "Separate opening and closing springs, with bounciness and speed adjustable in Settings",
      "Local persistence: preferences and JSON layout profiles in UserDefaults, and shelf files tracked with bookmarks",
      "Now Playing through a bundled MediaRemote adapter in the GitHub build, or Apple Events for Apple Music and Spotify in the sandboxed App Store edition",
      "Permission-aware camera and audio: the mirror and the Core Audio process tap run only while visible; audio is split into four bands with Accelerate and never recorded",
      "A Swift Testing suite covering motion math, layouts, the shelf, preferences, sounds, and battery alerts",
    ],
    repoUrl: "https://github.com/fnzh-i/Notchako-Unbothered-Notch",
    liveUrl: "https://notchako-website.vercel.app",
    releaseUrl: "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/tag/v1.0.0",
    releaseLabel: "Download v1.0.0 from GitHub",
    imageUrl: "/projects/notchako.png",
    imageAlt: "Notchako expanded from a MacBook notch on a dark desktop, showing a clock and Now Playing controls with demo content",
    imageWidth: 1440,
    imageHeight: 900,
    tagline: "Your notch, but effortlessly cool.",
    iconUrl: "/projects/notchako/icon.webp",
    software: {
      platform: "macos",
      operatingSystem: "macOS 15 or later",
      applicationCategory: "UtilitiesApplication",
      version: "1.0.0",
      downloadUrl: "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/download/v1.0.0/Notchako-1.0.0.zip",
    },
    screenshots: [
      { src: "/projects/notchako/expanded.webp", srcSmall: "/projects/notchako/expanded-720.webp", width: 1440, height: 900, caption: "Home", alt: "Expanded notch with clock and Now Playing widgets above a MacBook desktop" },
      { src: "/projects/notchako/customize.webp", srcSmall: "/projects/notchako/customize-720.webp", width: 1440, height: 900, caption: "Customize", alt: "Customize mode with removable clock, music, and app shortcut widgets, a layout profile menu, and Add Widget" },
      { src: "/projects/notchako/shelf.webp", srcSmall: "/projects/notchako/shelf-720.webp", width: 1440, height: 900, caption: "Shelf", alt: "Shelf holding three dropped items next to an AirDrop target" },
      { src: "/projects/notchako/settings.webp", srcSmall: "/projects/notchako/settings-720.webp", width: 1440, height: 900, caption: "Settings", alt: "In-notch settings with General, Notch, Music, Sounds, Alerts, and About tabs" },
    ],
    demo: "notchako",
    seoTitle: "Notchako — Native macOS Notch Utility | FN.SH",
    seoDescription: "Explore Notchako, a lightweight native macOS utility featuring a customizable Dynamic Island, fluid motion, widgets, music controls, and local-first functionality.",
    sections: [
      {
        title: "Problem & objective",
        lead: true,
        body: "On a notched MacBook, the space around the camera housing is usually wasted. The objective was to turn it into a glanceable surface for music, time, notes, and files, while staying light enough to leave running all day: native code, no Dock icon, and work only when something actually changes.",
      },
      {
        title: "Key features",
        lead: true,
        body: "Everything below ships in version 1.0.0. Differences between the GitHub and App Store editions are listed under Release & availability.",
        items: [
          "Dynamic expansion on hover, plus a peek state that slides out for alerts",
          "Customizable widgets: clock, Now Playing, calendar, notes, and app shortcuts, each in small, medium, or large",
          "Layout profiles, starting with Default and Focus, that can be created, duplicated, renamed, and deleted",
          "Now Playing with artwork, scrubbing, shuffle, previous, play/pause, next, and repeat",
          "Music bars driven by four frequency bands of system audio, with a gentle animated fallback",
          "A persistent shelf for files, images, links, and text, with drag-out and AirDrop",
          "A camera mirror that runs only while it is on screen",
          "Charger connected, fully charged, and low-battery notifications",
          "Adjustable size, bounciness, animation speed, delays, haptics, and bubble-pop sounds",
        ],
      },
      {
        title: "FluidMotion",
        body: "Text and number motion lives in FluidMotion, a separate SwiftUI library target in the same package, designed to be imported by other apps.",
        items: [
          "RollingCounter: odometer-style numbers where each digit rolls on its own reel",
          "Correct carries: unit tests confirm that 99 → 100 moves higher digits only in the final step and never shows a misleading intermediate number",
          "SoftEdgeMask: a gradient alpha mask for soft top and bottom fades",
          "FluidText: character, word, line, and block reveals",
          "FluidTextTransition: animated text replacement",
          "FluidMotionConfig: central stagger timing and easing curves",
          "Reduced motion is respected, and VoiceOver reads the final value rather than the rolling frames",
        ],
      },
      {
        title: "Engineering challenges",
        body: "The interface has to feel like part of the hardware without fighting macOS window management.",
        items: [
          "Native notch geometry: the size comes from NSScreen’s auxiliary top areas and top safe-area inset. Screens without a notch get a drawn one at the top centre.",
          "Window positioning: the panel keeps a fixed canvas and only the SwiftUI shape animates, so the window never resizes mid-spring.",
          "Displays: screen-parameter changes reposition the panel onto the first screen with a notch.",
          "Hover detection: event monitors test a hot zone instead of polling, with configurable open and close delays.",
          "Shape morphing: width, height, corner radius, and the bridge between the two ‘lenses’ interpolate as one animatable shape.",
          "Resource lifecycle: the camera session, audio tap, and display link stop as soon as their views leave the screen.",
          "Sandbox compatibility: the App Store edition replaces the private MediaRemote adapter with Apple Events and uses security-scoped bookmarks for the shelf.",
        ],
      },
      {
        title: "Release & availability",
        body: "Version 1.0.0 is a free, MIT-licensed download from GitHub Releases and requires macOS 15 or later. The GitHub build is not yet notarized, so macOS asks for a one-time approval on first launch. The repository also contains a sandboxed Mac App Store edition; a store link will be added once its listing is public.",
        items: [
          "GitHub release: Now Playing from any app that reports to macOS, including browsers, through the bundled MediaRemote adapter. Apple silicon.",
          "Mac App Store edition: App Sandbox on, with Now Playing from Apple Music and Spotify through Apple Events. Apple silicon and Intel.",
          "Both editions: widgets, layout profiles, shelf, AirDrop, mirror, alerts, and live music bars through the public system audio tap.",
          "Not included: a volume and brightness display remains on the roadmap.",
        ],
      },
    ],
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
    imageWidth: 1024,
    imageHeight: 644,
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
    featured: false,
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
    seoTitle: "Huling Piraso — Privacy-Preserving Computing | Evert Matthew Matias",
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
