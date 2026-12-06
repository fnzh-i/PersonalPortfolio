import { PROJECTS_DATA } from "./projectsData.ts";

const notako = PROJECTS_DATA.find((project) => project.id === "notako")!;

export const capabilities = [
  {
    title: "Frontend engineering",
    description:
      "Interfaces with intention. Responsive layouts, reusable components, and clear interactions.",
    tools: ["React", "TypeScript", "Tailwind CSS", "Vite"],
    reference: "GLTCH",
    href: "/projects/gltch",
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
    title: "Mobile development",
    description:
      "Building native, privacy-focused iOS applications. From thoughtful user experiences to on-device data management and App Store distribution.",
    tools: [...notako.technologies, "iOS"],
    reference: notako.title,
    href: `/projects/${notako.id}`,
  },
  {
    title: "Data & infrastructure",
    description:
      "Structured for the long run. Relational data, containerized environments, and maintainable tooling.",
    tools: ["MySQL", "MariaDB", "Docker", "Git"],
    reference: "MDT Mobile Integration",
    href: "/projects/mdt_mobile_integration",
  },
];
export const stackCategories = [
  {
    title: "Languages",
    items: ["PHP", "Java", "Kotlin", "Python", "C++", "TypeScript"],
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
    items: ["System Design", "API Design", "Performance", "Testing"],
  },
];
