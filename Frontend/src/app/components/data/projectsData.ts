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
    featured: true,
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
    featured: true,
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
];
