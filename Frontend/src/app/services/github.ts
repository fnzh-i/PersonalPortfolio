export type ContributionLevel =
  | "NONE"
  | "FIRST_QUARTILE"
  | "SECOND_QUARTILE"
  | "THIRD_QUARTILE"
  | "FOURTH_QUARTILE";
export type ContributionDay = {
  date: string;
  contributionCount: number;
  contributionLevel: ContributionLevel;
  weekday: number;
};
export type ActivityData = {
  username: string;
  fetchedAt: string;
  from: string;
  to: string;
  stale: boolean;
  calendar: {
    totalContributions: number;
    weeks: { contributionDays: ContributionDay[] }[];
  } | null;
  contributionVisibility?: "public" | "public-profile";
  repositoriesAvailable?: boolean;
  calendarNotice?: string;
  publicRepositories: number;
  languages: { name: string; repositories: number }[];
  repositoriesAnalyzed: number;
  recentRepositories: { name: string; url: string; pushedAt: string }[];
};
export function contributionStreaks(days: ContributionDay[], today: string) {
  const sorted = [...days]
    .filter((day) => day.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0,
    run = 0,
    previous = "";
  for (const day of sorted) {
    const adjacent =
      !previous ||
      Date.parse(`${day.date}T00:00:00Z`) -
        Date.parse(`${previous}T00:00:00Z`) ===
        86400000;
    run = day.contributionCount > 0 ? (adjacent ? run + 1 : 1) : 0;
    longest = Math.max(longest, run);
    previous = day.date;
  }
  let index = sorted.length - 1;
  if (sorted[index]?.date === today && sorted[index].contributionCount === 0)
    index--;
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86400000)
    .toISOString()
    .slice(0, 10);
  let current = 0;
  if (sorted[index] && sorted[index].date >= yesterday) {
    for (; index >= 0 && sorted[index].contributionCount > 0; index--) {
      if (
        current > 0 &&
        Date.parse(`${sorted[index + 1].date}T00:00:00Z`) -
          Date.parse(`${sorted[index].date}T00:00:00Z`) !==
          86400000
      )
        break;
      current++;
    }
  }
  return { current, longest };
}
