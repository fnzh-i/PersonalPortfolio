import type { AppPlatform, Project } from "./projectsData.ts";

// Apple’s official artwork, one per storefront. Never substitute one for another.
export const STORE_BADGES: Record<AppPlatform, { store: string; src: string; alt: string; width: number; height: number }> = {
  ios: { store: "App Store", src: "/projects/notako/app-store.svg", alt: "Download on the App Store", width: 120, height: 40 },
  macos: { store: "Mac App Store", src: "/badges/mac-app-store.svg", alt: "Download on the Mac App Store", width: 156, height: 40 },
};

/** A badge only exists for a verified public listing (`appStoreUrl`). */
export function storeBadge(project: Project) {
  if (!project.appStoreUrl) return null;
  const badge = STORE_BADGES[project.software?.platform ?? "ios"];
  return { ...badge, href: project.appStoreUrl, label: `Download ${project.title} on the ${badge.store}` };
}
