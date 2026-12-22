import { PROJECTS_DATA } from "./projectsData.ts";

const notako = PROJECTS_DATA.find((project) => project.id === "notako")!;
const notchako = PROJECTS_DATA.find((project) => project.id === "notchako")!;
// Shared Swift and SwiftUI appear once; each product adds its own framework.
const appleTools = [...new Set([...notako.technologies, ...notchako.technologies])];

export type Capability = {
  title: string;
  description: string;
  tools: string[];
  reference: string;
  href: string;
  /** Optional second example, rendered inline after the first. */
  secondary?: { reference: string; href: string };
};

export const capabilities: Capability[] = [
  {
    title: "Frontend engineering",
    description:
      "Interfaces with intention. Responsive, multilingual layouts, accessible motion, and clear interactions.",
    tools: ["React", "TypeScript", "Tailwind CSS", "Vite"],
    reference: "TBP PH",
    href: "/projects/tbp-ph",
    secondary: { reference: "GLTCH", href: "/projects/gltch" },
  },
  {
    title: "Backend & API systems",
    description:
      "The invisible foundations. Authentication, reliable data flows, and APIs that connect products.",
    tools: ["Laravel", "PHP", "REST APIs", "Sanctum"],
    reference: "MDT Mobile Integration",
    href: "/projects/mdt_mobile_integration",
  },
  {
    title: "Native Apple development",
    description:
      "Building native iOS and macOS apps with fluid interfaces, signed local communication, accessible motion, and secure release engineering.",
    tools: [...appleTools, "iOS", "macOS"],
    reference: notako.title,
    href: `/projects/${notako.id}`,
    secondary: { reference: notchako.title, href: `/projects/${notchako.id}` },
  },
  {
    title: "Data & infrastructure",
    description:
      "Structured for the long run. Relational data, CI/CD, verified artifacts, and governed multi-agent automation.",
    tools: ["MySQL", "MariaDB", "Docker", "Git", "Python", "CI/CD"],
    reference: "FNZ-Swarm",
    href: "/projects/fnz-swarm",
    secondary: { reference: "MDT Mobile Integration", href: "/projects/mdt_mobile_integration" },
  },
];
export const stackCategories = [
  {
    title: "Languages",
    items: ["PHP", "Java", "Kotlin", "Python", "C++", "TypeScript", "Swift"],
  },
  {
    title: "Frameworks",
    items: ["Laravel", "React", "Vite", "Tailwind CSS", "Bootstrap"],
  },
  {
    title: "Data",
    items: ["MySQL", "MariaDB", "Firebase", "Supabase", "SQLite"],
  },
  { title: "Infrastructure", items: ["Docker", "AWS", "NGINX", "Linux"] },
  {
    title: "Tooling",
    items: ["Git", "Postman", "Figma", "Android Studio", "VS Code"],
  },
  {
    title: "Practices",
    items: ["System Design", "API Design", "Performance", "Testing", "Accessibility", "Release Engineering"],
  },
];
