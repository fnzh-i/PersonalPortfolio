export type AppPlatform = "ios" | "macos";

/** Availability is independent of the editorial status label. */
export type ProjectReleaseState = "released" | "public-site" | "open-source" | "in-development" | "prototype" | "contribution";
export type ProjectSchemaType = "SoftwareApplication" | "SoftwareSourceCode" | "WebApplication" | "WebSite" | "CreativeWork";
export type ProjectRelatedLink = { label: string; href: string };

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
  releaseState?: ProjectReleaseState;
  schemaType?: ProjectSchemaType;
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
  /** Independent public destinations, never private source or restricted interfaces. */
  relatedLinks?: ProjectRelatedLink[];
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
    id: "notchako",
    title: "Notchako",
    coverTitle: "Notchako",
    subtitle: "Unbothered Notch",
    category: "Independent macOS app",
    status: "v1.2.1 · Notarized GitHub release",
    releaseState: "released",
    schemaType: "SoftwareApplication",
    technologies: ["Swift", "SwiftUI", "AppKit", "Sparkle"],
    summary: "A local-first macOS workspace that expands from the notch with fluid widgets, a persistent shelf, optional companions, and signed updates.",
    fullSummary: "Notchako: Unbothered Notch turns the MacBook notch into a small, customizable workspace. Hover to open widgets for time, music, calendars, notes, and app shortcuts. Drop files on the persistent shelf to open, drag out, or share them. Built independently in Swift, SwiftUI, and AppKit, it keeps the core experience local and lets users install optional companions separately. The public Direct edition is Developer ID signed and notarized by Apple.",
    highlights: [
      "SwiftUI hosted in a borderless, non-activating AppKit panel above the menu bar",
      "Event-driven hover and display positioning, with IOKit power-source notifications and native concurrency",
      "Custom animatable notch geometry, spring motion, and configurable layout profiles",
      "Persistent shelf and local preferences, with bookmark-based file access",
      "Proportional battery fill and rolling clock, battery, calendar, and playback-time digits",
      "Optional isolated companion processes with authenticated local IPC and on-demand lifecycle",
      "User-approved updates from a signed feed and versioned archive using Sparkle 2.11.0",
      "Reduce Motion, accurate accessibility values, and a tested native motion library",
    ],
    repoUrl: "https://github.com/fnzh-i/Notchako-Unbothered-Notch",
    liveUrl: "https://notchako-website.vercel.app",
    releaseUrl: "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/tag/v1.2.1",
    releaseLabel: "Download v1.2.1 from GitHub",
    relatedLinks: [
      { label: "Download Direct ZIP", href: "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/download/v1.2.1/Notchako-Direct-1.2.1.zip" },
      { label: "Browser Live Audio 1.0.1", href: "https://github.com/fnzh-i/Notchako-Extensions/releases/tag/browser-live-audio-v1.0.1" },
      { label: "NotchWho 0.1.1 (experimental)", href: "https://github.com/fnzh-i/Notchako-Extensions/releases/tag/notchwho-v0.1.1" },
    ],
    imageUrl: "/projects/notchako.png",
    imageAlt: "Notchako expanded from a MacBook notch on a dark desktop with sample widget content",
    imageWidth: 1440,
    imageHeight: 900,
    tagline: "Your notch, but effortlessly cool.",
    iconUrl: "/projects/notchako/icon.webp",
    software: {
      platform: "macos",
      operatingSystem: "macOS 15 or later",
      applicationCategory: "UtilitiesApplication",
      version: "1.2.1",
      downloadUrl: "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/download/v1.2.1/Notchako-Direct-1.2.1.zip",
    },
    screenshots: [
      { src: "/projects/notchako/expanded.webp", srcSmall: "/projects/notchako/expanded-720.webp", width: 1440, height: 900, caption: "Home", alt: "Expanded notch with clock and Now Playing widgets above a MacBook desktop" },
      { src: "/projects/notchako/customize.webp", srcSmall: "/projects/notchako/customize-720.webp", width: 1440, height: 900, caption: "Customize", alt: "Customize mode with removable clock, music, and app shortcut widgets, a layout profile menu, and Add Widget" },
      { src: "/projects/notchako/shelf.webp", srcSmall: "/projects/notchako/shelf-720.webp", width: 1440, height: 900, caption: "Shelf", alt: "Shelf holding three sample items next to an AirDrop target" },
      { src: "/projects/notchako/settings.webp", srcSmall: "/projects/notchako/settings-720.webp", width: 1440, height: 900, caption: "Settings", alt: "In-notch settings panel showing preferences for the workspace" },
      { src: "/projects/notchako/hover-roll.webp", srcSmall: "/projects/notchako/hover-roll-720.webp", width: 1440, height: 900, caption: "Hover roll-in · synthetic QA fixture", alt: "Actual Notchako QA render showing rolling hover digits with mock battery and time values" },
      { src: "/projects/notchako/extensions.webp", srcSmall: "/projects/notchako/extensions-720.webp", width: 1440, height: 900, caption: "Extensions footer · simulated QA states", alt: "Actual Notchako QA render of the centered extension note with fixture extension status and version values" },
    ],
    demo: "notchako",
    seoTitle: "Notchako — Native macOS Notch Utility | FN.SH",
    seoDescription: "Explore Notchako Direct 1.2.1, a notarized native macOS workspace with customizable widgets, fluid motion, optional companions, and signed updates.",
    sections: [
      {
        title: "Problem & objective",
        lead: true,
        body: "On a notched MacBook, the space around the camera housing is usually wasted. The objective was to make it a glanceable surface for music, time, notes, and files, while staying lightweight enough to leave running throughout the day.",
      },
      {
        title: "My contribution",
        lead: true,
        body: "Independent design and development of the native interface, motion library, widget layouts, local persistence, companion integration, release workflow, and public distribution.",
      },
      {
        title: "Key features",
        lead: true,
        body: "The workspace combines glanceable information and practical tools without taking over the desktop. The browser demonstration is an illustrative simulation, not a running copy of the macOS app.",
        items: [
          "Dynamic expansion on hover and a compact peek state for alerts",
          "Customizable clock, Now Playing, calendar, notes, and app shortcut widgets with reusable layout profiles",
          "Persistent shelf for files, images, links, and text, with drag-out and AirDrop",
          "Compact battery percentage on the left with proportional fill and charging alerts",
          "Camera mirror while visible, adjustable animation speed, delay, bounciness, haptics, and bubble-pop sounds",
          "Measured settings height that grows with the content rather than clipping or leaving unnecessary space",
        ],
      },
      {
        title: "FluidMotion",
        body: "Text and number motion is implemented in FluidMotion, a separate SwiftUI library target in the same package. Its digit reels preserve visual continuity while revealing the actual final value.",
        items: [
          "RollingCounter: odometer-style digits; tests verify that 99 → 100 rolls higher digits only during the final carry",
          "Hover-triggered clock, battery, calendar, and playback-time reveals",
          "SoftEdgeMask and FluidText: gradient masks and character, word, line, or block reveals",
          "FluidTextTransition and FluidMotionConfig: centralized stagger timing and easing",
          "Reduce Motion is respected, and assistive technologies receive the actual value rather than intermediate rolling frames",
        ],
      },
      {
        title: "Engineering challenges",
        body: "The interface has to feel like part of the hardware without fighting macOS window management. Native window positioning, event monitoring, display changes, and permission-aware resource lifecycles keep the surface responsive.",
        items: [
          "Native notch geometry from NSScreen safe-area and auxiliary display information, with an on-screen notch for displays without one",
          "A fixed panel canvas and animated shape, avoiding window resizing during the spring",
          "Authenticated local IPC and companion restart handling, without treating a started process as proof of a successful connection",
        ],
      },
      {
        title: "Companion applications",
        body: "The host and optional extensions are independently installable. Each companion keeps its process, permissions, and distribution separate from the host.",
        items: [
          "Browser Live Audio 1.0.1: media status and live levels, separately installed and permissioned",
          "NotchWho 0.1.1: experimental on-device recognition integration; no bundled recognition models, separate model setup and enrollment required",
          "NotchWho is not system authentication, does not unlock macOS, and does not replace Touch ID",
          "Neither extension is included in the Direct host archive; installation and permission choices remain with the user",
        ],
      },
      {
        title: "Secure distribution & updates",
        body: "The universal Direct package uses Apple Developer ID signing, notarization and stapling. Sparkle verifies signed update metadata and the versioned update archive with a separate update-signing identity. Checksums and artifact readback validate the public release.",
        items: [
          "Update checks are opt-in; installing an available update requires user choice",
          "Invalid signed metadata or altered archives are rejected",
          "A real subsequent-version download, installation and relaunch remains a future end-to-end verification step",
        ],
      },
      {
        title: "Verification",
        body: "The December 2026 release checks recorded 267 passing Swift tests (254 host and 13 FluidMotion), repeated hover visual checks, companion restart verification, signed archive validation, Apple notarization, and public artifact checksum readback. Companion CI test jobs were green; the public binaries were signed and notarized locally, not by CI.",
      },
      {
        title: "Release & availability",
        body: "Version 1.2.1 is a free, MIT-licensed, Developer ID-signed and notarized download from GitHub Releases for macOS 15 or later, on Apple silicon and Intel. The separately available companions are optional. This case study describes the public Direct edition.",
        items: [
          "Download the versioned ZIP, extract Notchako Direct.app, and move it to Applications",
          "The signed feed supports future update checks in the app; it is not the installation download",
          "A separate Mac App Store edition exists in source; no verified public store listing is linked here",
          "Companion recognition and future real update-install verification are not presented as completed production QA",
        ],
      },
    ],
    featured: true,
  },
  {
    id: "notako",
    title: "Notako",
    coverTitle: "Notako",
    subtitle: "Smart Action Tracker",
    category: "Independent iOS app",
    status: "v1.6 · Available on the App Store",
    releaseState: "released",
    schemaType: "SoftwareApplication",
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
    software: { platform: "ios", operatingSystem: "iOS 18 or later", applicationCategory: "ProductivityApplication", version: "1.6" },
    seoTitle: "Notako — Smart Action Tracker | Evert Matthew Matias",
    seoDescription: "A native iOS productivity app for tasks, notes, planning, focus, and rewarding everyday progress.",
    sections: [
      { title: "Problem & objective", body: "Personal productivity should be rewarding without adding friction. Notako brings daily planning, notes, tasks, and focus together in a single native interface." },
      { title: "My contribution", body: "Independent product design and development, including native interaction design, local persistence, widgets, task and notes workflows, and App Store distribution." },
      { title: "Engineering challenges", body: "Recent source work includes localization, Quick Capture workflows, sync, and updates to widgets. The localization system and its additional language catalogs are implemented in source, but the public store listing declares English; additional distributed languages are not claimed here." },
      { title: "Release & availability", body: "Notako 1.6 is available on the App Store in the Philippines as of December 2026 and requires iOS 18 or later. Use the official listing for current version, device compatibility, language availability, and release details." },
    ],
    featured: true,
  },
  {
    id: "fnz-swarm",
    title: "FNZ-Swarm",
    coverTitle: "FNZ-Swarm",
    subtitle: "Governed native orchestration",
    category: "Developer tools / AI orchestration",
    status: "Open source · v4.5 source",
    releaseState: "open-source",
    schemaType: "SoftwareSourceCode",
    technologies: ["Python", "CLI", "Git"],
    summary: "A native-first orchestration framework for multi-agent coding workflows, governed specialist roles, bounded resources, and recoverable work.",
    fullSummary: "FNZ-Swarm structures coding work into specialist tasks, evidence checks, and governed integration. It adapts orchestration to the available host, separates quality from requested worker breadth, tracks bounded resource acknowledgments, and records checkpoints for recovery. The public source includes MEGACOOK, ZERG, and MEGAZERG profiles; they request orchestration behavior rather than guaranteeing a particular number of simultaneous agents.",
    highlights: [
      "Specialist routing and dependency-aware task scheduling",
      "MEGACOOK quality profile and ZERG/MEGAZERG requested worker breadth",
      "Scoped resource acknowledgment, atomic reservations, and typed lifecycle tracking",
      "Checkpoints, recovery tooling, independent review, and guardrails",
      "Validated public source and deterministic synthetic capacity tests",
    ],
    repoUrl: "https://github.com/fnzh-i/FNZ-Swarm",
    documentationUrl: "https://github.com/fnzh-i/FNZ-Swarm#readme",
    imageUrl: "/projects/fnz-swarm.png",
    imageAlt: "Editorial diagram of FNZ-Swarm showing a coordinator routing work to specialist agents with verification and recovery stages.",
    imageWidth: 1440,
    imageHeight: 900,
    seoTitle: "FNZ-Swarm — Governed AI Orchestration | FN.SH",
    seoDescription: "A native-first open-source orchestration framework for scoped coding agents, resource governance, independent review, and recovery.",
    sections: [
      { title: "Problem & objective", body: "More agents do not automatically mean better work. The goal is to make independent coding tasks useful, governed, recoverable, and verifiable within the host's actual capabilities." },
      { title: "My contribution", body: "Design and implementation of the orchestration workflow, task routing, resource consent model, scheduler, reservation ledger, checkpoint/recovery tools, and source-level tests." },
      { title: "Engineering challenges", body: "Requested breadth must be distinguished from granted capacity. The scheduler uses bounded acknowledgments, dependency-aware allocation, and explicit lifecycle states rather than assuming the host can start every requested worker." },
      { title: "Verification & limitations", body: "The December 2026 v4.5 source report recorded 138 passing tests. Synthetic tests exercised reservations for up to 128 workers; this is not evidence of 128 concurrent native agents, a global skill installation, or an independently verified live dispatch limit." },
      { title: "Release & availability", body: "The v4.5 source implementation is merged into the public GitHub repository. The local helper exposes routing, consent, wave lifecycle, and recovery commands; it does not launch agents or paid services itself." },
    ],
    featured: true,
  },
  {
    id: "tbp-ph",
    title: "TBP PH",
    coverTitle: "TBP PH",
    subtitle: "Community, tourism & local stories",
    category: "Multilingual website / Editorial systems",
    status: "Public website · CMS in development",
    releaseState: "public-site",
    schemaType: "WebSite",
    technologies: ["Next.js", "TypeScript", "React", "Localization"],
    summary: "A multilingual community and tourism website with responsive editorial content, localization, and SEO-aware public routing.",
    fullSummary: "The TBP PH public site brings community stories, tourism highlights, events, and social-impact coverage into a responsive multilingual experience. Public content and internal editorial tooling are intentionally distinct: the website is live, while its CMS and staff tools remain in development and have not been deployed.",
    highlights: [
      "Next.js and TypeScript with multilingual routing and localized editorial layouts",
      "English root homepage with self-canonical routing and a legacy /en/ redirect",
      "Aligned canonical, hreflang, robots, sitemap, and public content approval boundaries",
      "Community stories, destination content, responsive layouts, and event recaps",
      "CMS and internal editorial tools in development, not deployed",
    ],
    liveUrl: "https://tbp-ph.vercel.app/",
    imageUrl: "/projects/tbp-ph.png",
    imageAlt: "Editorial illustration of the TBP PH emblem and multilingual public website routes, without showing the private CMS.",
    imageWidth: 1440,
    imageHeight: 900,
    seoTitle: "TBP PH — Multilingual Community Website | FN.SH",
    seoDescription: "A responsive public community and tourism website with multilingual editorial content and SEO-aware routing. Its CMS is still in development.",
    sections: [
      { title: "Problem & objective", body: "The public website needs to present a coherent picture of the TBP Familia's community, tourism, and event stories without duplicating editorial content across pages or languages." },
      { title: "My contribution", body: "Public-facing responsive interfaces, localization and routing, editorial story and event presentation, and search-discovery fixes. Internal content management architecture is separate from the deployed public site." },
      { title: "Engineering challenges", body: "The previous default-language redirect complicated crawler access. English now has a self-canonical homepage at the root, other languages retain explicit routes, and canonical and sitemap signals agree with the public content and preview safeguards." },
      { title: "Verification", body: "Desktop and smartphone Google Inspection live tests successfully crawled the canonical homepage. This demonstrates indexability, not that Google has already indexed the page or that rankings have improved." },
      { title: "CMS & internal editorial tools", body: "In development; not deployed. Editorial workflows and internal content management are being developed separately. The public website does not represent a live CMS, and restricted staff interfaces are not linked." },
      { title: "Release & availability", body: "The public website is available. Its CMS is still in development and has not been deployed. The source repository is private." },
    ],
    featured: true,
  },
  {
    id: "notedbro",
    title: "NotedBro",
    coverTitle: "NotedBro",
    subtitle: "Context that carries forward",
    category: "Developer tools / Knowledge",
    status: "Open-source release v1.1.0",
    releaseState: "open-source",
    schemaType: "SoftwareSourceCode",
    technologies: ["Python", "Markdown", "Git"],
    summary: "A local toolkit for developers to keep connected notes and carry useful context between AI coding sessions.",
    fullSummary: "NotedBro saves useful session context as small, linked Markdown files. Developers can keep decisions and project knowledge alongside readable session summaries, with optional Obsidian graph and canvas views. Distributed as an MIT-licensed GitHub template and versioned release.",
    highlights: ["Python setup and migration scripts", "Portable optional GitHub CLI authentication and clean release safeguards", "Markdown files for persistence; no application database", "Local instruction files and supported Claude Code / Cursor hooks", "Manual session filing for Codex and browser workflows", "Optional Obsidian graph and canvas views"],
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
      { title: "Engineering challenges", body: "Setup must preserve existing configuration and customized files. Migration checks use historical checksums; session filing guards against duplicate delivery, and portable authentication keeps GitHub CLI optional. Clean release checks protect the starter files." },
      { title: "Release & availability", body: "Public v1.1.0 release and GitHub template under the MIT license. Setup uses Git and Python 3.9 or later. macOS is the primary platform; portable workflows are tested on macOS and Linux. Automatic remote upgrade installation remains incomplete." },
    ],
    featured: false,
  },
  {
    id: "fnzracer",
    title: "FNZRacer",
    coverTitle: "FNZRacer",
    subtitle: "Simulated motorcycle tuning",
    category: "Simulation / Interactive systems",
    status: "In development",
    releaseState: "in-development",
    schemaType: "CreativeWork",
    technologies: ["Node.js", "Express", "Socket.IO", "JavaScript"],
    summary: "An interactive motorcycle tuning and racing simulator exploring a linked dyno, ECU telemetry, and tuning workflows.",
    fullSummary: "FNZRacer explores how a browser-based motorcycle tuning simulator can link a desktop dyno bay with a phone-sized ECU interface. It models tuning, telemetry, and racing interactions, with estimated simulation data rather than real vehicle measurements. The project is still in development.",
    highlights: [
      "Dual-screen room-linked desktop and mobile workflows",
      "Simulated telemetry, dyno curves, garage and workshop tuning",
      "Estimated physics, procedural audio, and interactive browser interfaces",
      "Automated checks and responsive browser testing",
    ],
    imageUrl: "/projects/fnzracer.png",
    imageAlt: "Development capture of FNZRacer’s browser-based simulator overview with a motorcycle illustration and garage controls.",
    imageWidth: 1440,
    imageHeight: 900,
    seoTitle: "FNZRacer — Motorcycle Tuning Simulator in Development | FN.SH",
    seoDescription: "A development-stage browser motorcycle tuning and racing simulator with linked interfaces and estimated telemetry.",
    sections: [
      { title: "Problem & objective", body: "Explore motorcycle tuning and performance concepts through simulated interaction instead of real vehicle measurements, with an interface that works across desktop and mobile views." },
      { title: "My contribution", body: "Development of the integrated simulator, backend room and telemetry flow, modeled tuning interactions, and browser-based game interfaces." },
      { title: "Verification & limitations", body: "The development report recorded 63 automated tests and browser smoke checks. Physics and telemetry are model estimates; real-world calibration, physical accuracy, cross-device behavior, and endurance testing remain unverified. This is not a tool for actual vehicle tuning." },
      { title: "Release & availability", body: "In development. No public release or download is linked; the source repository is private." },
    ],
    featured: false,
  },
  {
    id: "yapako",
    title: "Yapako",
    coverTitle: "Yapako",
    subtitle: "On-device meeting assistant",
    category: "Native macOS / Local AI",
    status: "In development",
    releaseState: "in-development",
    schemaType: "CreativeWork",
    technologies: ["SwiftUI", "Core Audio", "Whisper", "MLX", "SwiftData"],
    summary: "A native meeting assistant exploring local transcription, note generation, explicit capture consent, and recoverable workflows.",
    fullSummary: "Yapako explores turning a recording session into searchable notes through on-device transcription and summarization. Its native interface is designed around consent, pause and recovery, local persistence, and export. It remains a project in development; production meeting-capture or transcription accuracy is not asserted.",
    highlights: [
      "Native SwiftUI interface and local SwiftData persistence",
      "Core Audio and microphone capture paths with explicit consent controls",
      "Whisper transcription, Silero voice-activity detection, and MLX summarization experiments",
      "Pause and recovery workflow, with TXT and Markdown export",
    ],
    imageUrl: "/projects/yapako.png",
    imageAlt: "Development capture of Yapako’s empty on-device meeting-note dashboard with model setup still required.",
    imageWidth: 1440,
    imageHeight: 900,
    seoTitle: "Yapako — On-Device Meeting Assistant in Development | FN.SH",
    seoDescription: "A development-stage native meeting assistant exploring local capture, transcription, note generation, and recovery.",
    sections: [
      { title: "Problem & objective", body: "Meeting notes should be useful without unnecessarily sending sensitive recordings to external services. The prototype explores an on-device workflow with explicit user consent and recoverable local sessions." },
      { title: "My contribution", body: "Native application architecture, capture and transcription integration, local summarization and storage workflows, consent controls, and text export." },
      { title: "Verification & limitations", body: "The development report recorded 34 shared-core tests and native debug/release build checks. Live audio permissions, device changes, prolonged sessions, multilingual quality, and transcription accuracy remain pending validation. Any illustrative transcript is synthetic." },
      { title: "Release & availability", body: "In development. No public app release, download, or meeting service is linked; the source repository is private." },
    ],
    featured: false,
  },
  {
    id: "matako",
    title: "Matako",
    coverTitle: "Matako",
    subtitle: "Local gaze estimation",
    category: "Native macOS / Research",
    status: "In development",
    releaseState: "in-development",
    schemaType: "CreativeWork",
    technologies: ["SwiftUI", "Vision", "AVFoundation"],
    summary: "A privacy-conscious macOS research prototype exploring coarse webcam gaze estimation and local calibration.",
    fullSummary: "Matako explores estimating a person's approximate gaze direction from an ordinary webcam using native macOS frameworks. A local point-based calibration and offset workflow are designed to make the experiment observable and adjustable. It is still in development, not a biometric authentication system or cursor-control product.",
    highlights: [
      "Native SwiftUI calibration and display interface",
      "Vision and AVFoundation-based webcam experimentation",
      "Local point-based calibration and quick offset correction",
      "No account, downloaded recognition models, or public gaze-data service",
    ],
    imageUrl: "/projects/matako.png",
    imageAlt: "Editorial illustration of a gaze-estimation calibration grid and local processing flow; not an application screenshot.",
    imageWidth: 1440,
    imageHeight: 900,
    seoTitle: "Matako — Local Gaze Estimation in Development | FN.SH",
    seoDescription: "A native macOS research prototype exploring coarse webcam gaze estimation and local calibration.",
    sections: [
      { title: "Problem & objective", body: "Explore whether a conventional webcam can support coarse gaze-estimation experiments using local calibration and native frameworks, without presenting that experiment as an authentication or control system." },
      { title: "My contribution", body: "Native camera preview, point-based calibration, gaze-estimation prototype, and local correction workflow." },
      { title: "Verification & limitations", body: "The development report recorded 40 hosted tests and an Apple silicon smoke check. Physical gaze accuracy and reliability remain unverified; the project does not offer cursor control, biometric authentication, or macOS unlock." },
      { title: "Release & availability", body: "In development. No public release or download is linked; the source repository is private." },
    ],
    featured: false,
  },
  {
    id: "thocci",
    title: "Thocci",
    coverTitle: "Thocci",
    subtitle: "Floating keyboard contribution",
    category: "Open-source contribution / Desktop tools",
    status: "In development · Open-source contribution",
    releaseState: "contribution",
    schemaType: "CreativeWork",
    technologies: ["Rust", "JavaScript", "Cross-platform CI"],
    summary: "Contribution work on a cross-platform keyboard utility, including a configurable floating keyboard and input-broker safeguards.",
    fullSummary: "Thocci is an existing upstream desktop keyboard utility. My contribution explores an optional floating keyboard, configurable size and position, input-broker authentication, and cross-platform CI preparation. The contributed feature work is still in development and is not presented as my own independent product or an official upstream release.",
    highlights: [
      "Optional floating keyboard disabled by default",
      "Position and size controls",
      "Authenticated shared-input broker and security-focused lifecycle checks",
      "Rust and JavaScript regression checks and CI preparation",
    ],
    repoUrl: "https://github.com/fnzh-i/Thocci/tree/feat/feat-floating-keyboard",
    relatedLinks: [{ label: "Upstream artwork reference (MIT)", href: "https://github.com/ItzEvhyx/Thocci/blob/eb0a259fbe9722526c23a776ff1611b5569d6179/assets/readme/thocci-dashboard-dark.png" }],
    imageUrl: "/projects/thocci.png",
    imageAlt: "Upstream Thocci dashboard reference showing its keyboard sound interface and sleeping mascot; not a contribution screenshot.",
    imageWidth: 1440,
    imageHeight: 900,
    seoTitle: "Thocci — Open-Source Contribution in Development | FN.SH",
    seoDescription: "In-development contribution to an existing cross-platform keyboard utility, including floating keyboard controls and input-broker safeguards.",
    sections: [
      { title: "Problem & objective", body: "Explore an opt-in floating keyboard that can be sized and positioned without changing the utility's established default behavior." },
      { title: "My contribution", body: "Feature-branch work on the floating keyboard surface, input-broker authentication, and cross-platform test preparation. Thocci and its existing releases belong to the upstream project; this case study covers only the contributed changes." },
      { title: "Verification & limitations", body: "The contribution report recorded 89 Rust and 23 Node tests, plus formatting and lint checks. Physical Windows, Linux, and macOS verification and official upstream release integration remain unverified." },
      { title: "Release & availability", body: "In-development open-source contribution. The public link is the contribution feature branch, not an independently published application or release. The cover uses the upstream Thocci dashboard reference (Copyright 2026 Yhvhan, MIT); the license notice accompanies the artwork." },
    ],
    featured: false,
  },
  {
    id: "huling-piraso",
    title: "Huling Piraso",
    coverTitle: "Huling Piraso",
    subtitle: "Who gets the last piece?",
    category: "Interactive web / Privacy",
    status: "Educational prototype",
    releaseState: "prototype",
    schemaType: "CreativeWork",
    technologies: ["React", "TypeScript", "Web Crypto", "Node.js"],
    summary: "A two-player game that compares hunger privately to decide who gets the last piece of food.",
    fullSummary: "Players join a private room, compare verification codes, and lock in their hunger scores. A garbled comparison circuit and oblivious transfer reveal only the winner or a tie. This educational semi-honest prototype is not audited for malicious participants or high-stakes use. Its group-round experiment is in beta. The source repository is private; no public demo is currently linked.",
    highlights: ["React + TypeScript interface with a Node.js relay", "Web Crypto / ECDH and AES-GCM", "Garbled comparison circuit and oblivious transfer", "Private rooms and a visible protocol computation trace"],
    imageUrl: "/projects/huling-piraso.png",
    imageAlt: "Huling Piraso’s game homepage and private hunger comparison options",
    seoTitle: "Huling Piraso — Privacy-Preserving Computing | Evert Matthew Matias",
    sections: [
      { title: "Problem & objective", body: "Make a privacy-preserving two-player comparison understandable through a playful scenario rather than a black-box result." },
      { title: "My contribution", body: "Interactive application and computation-trace work, protocol presentation, and the educational case-study pitch." },
      { title: "Verification & limitations", body: "The v0.2.0 development report recorded 34 unit, cryptography, and relay tests, a two-browser tie check, and responsive checks. The prototype has not received an independent cryptographic audit; physical cross-device HTTPS verification and malicious-party assurance are not claimed." },
      { title: "Release & availability", body: "Educational prototype with a visible computation trace. No public deployment or source repository is linked." },
    ],
    featured: false,
  },
  {
    id: "dolphub",
    title: "Dolphub",
    coverTitle: "Dolphub",
    subtitle: "One link. Every project.",
    category: "Student portfolios / Web",
    status: "Live Product",
    releaseState: "public-site",
    schemaType: "WebApplication",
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
    releaseState: "in-development",
    schemaType: "CreativeWork",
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
    releaseState: "prototype",
    schemaType: "SoftwareSourceCode",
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
    id: "redrum",
    title: "Redrum",
    coverTitle: "Redrum",
    subtitle: "A live digital identity",
    category: "Personal web",
    status: "Public website",
    releaseState: "public-site",
    schemaType: "WebSite",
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
