import FluidNumber from "../fluid/FluidNumber";
import { useEffect, useState } from "react";
import { contributionStreaks, type ActivityData } from "../../services/github";
import ContributionHeatmap from "./ContributionHeatmap";
import { SectionHeading } from "../Editorial";
export default function GitHubActivity() {
  const [data, setData] = useState<ActivityData | undefined>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 18000);
    fetch("/api/github", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (
          !response.ok ||
          !response.headers.get("content-type")?.includes("application/json")
        )
          throw new Error("Unavailable");
        const result = (await response.json()) as ActivityData;
        if (
          result.username !== "fnzh-i" ||
          !Array.isArray(result.languages) ||
          !result.fetchedAt
        )
          throw new Error("Invalid response");
        if (mounted) {
          setData(result);
          setError(false);
        }
      })
      .catch(() => {
        if (mounted) setError(true);
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      mounted = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);
  const days =
    data?.calendar?.weeks.flatMap((week) => week.contributionDays) ?? [];
  const streaks = contributionStreaks(
    days,
    data?.to ?? new Date().toISOString().slice(0, 10),
  );
  return (
    <section
      className="section"
      id="github-activity"
      data-bit-context="github-activity"
      data-scroll-label="GitHub activity"
      tabIndex={-1}
      aria-labelledby="activity-title"
    >
      <SectionHeading
        number="03"
        label="GitHub / Contribution history"
        title="A practice of building."
        bitAnchor="github-heading-right"
      />
      <div className="activity-panel">
        <div className="activity-status eyebrow">
          <span id="activity-title">DEVELOPMENT ACTIVITY / @FNZH-I</span>
          <a
            href="https://github.com/fnzh-i"
            target="_blank"
            rel="noreferrer"
            className="text-link"
          >
            View GitHub profile ↗
          </a>
        </div>
        {!data && !error && (
          <div role="status">
            <div className="activity-skeleton" />
            <p className="scope-note">Loading GitHub activity…</p>
          </div>
        )}
        {!data && error && (
          <div className="activity-unavailable" role="status">
            <div>
              <h3>The work continues on GitHub.</h3>
              <p>
                Live activity is currently unavailable. Explore my public
                repositories and contribution history on GitHub.
              </p>
            </div>
            <a
              className="button"
              href="https://github.com/fnzh-i"
              target="_blank"
              rel="noreferrer"
            >
              Explore GitHub ↗
            </a>
          </div>
        )}
        {data && (
          <>
            {data.calendar ? (
              <>
                <p className="scope-note">
                  {data.from} — {data.to} ·{" "}
                  {data.calendar.totalContributions.toLocaleString()} contributions
                </p>
                <ContributionHeatmap weeks={data.calendar.weeks} />
                {data.contributionVisibility === "public-profile" && <p className="scope-note">Contribution history reflects publicly visible GitHub profile activity, including anonymized private contribution counts when enabled on GitHub. Private repository details are excluded.</p>}
              </>
            ) : (
              <p className="scope-note">{data.calendarNotice}</p>
            )}
            <dl className="activity-stats">
              {data.calendar && (
                <div>
                  <dt>CONTRIBUTIONS / DISPLAYED PERIOD</dt>
                  <dd><FluidNumber value={data.calendar.totalContributions} /></dd>
                </div>
              )}
              <div>
                <dt>PUBLIC ORIGINAL REPOSITORIES</dt>
                <dd>{data.repositoriesAvailable === false ? "Unavailable" : <FluidNumber value={data.publicRepositories} delayMs={70} />}</dd>
              </div>
              {data.calendar && (
                <>
                  <div>
                    <dt>CURRENT STREAK / UTC DAYS</dt>
                    <dd>
                      <FluidNumber value={streaks.current} delayMs={140} />
                      <span className="sr-only"> days</span>
                    </dd>
                  </div>
                  <div>
                    <dt>LONGEST STREAK / DISPLAYED PERIOD</dt>
                    <dd>
                      <FluidNumber value={streaks.longest} delayMs={210} />
                      <span className="sr-only"> days</span>
                    </dd>
                  </div>
                </>
              )}
            </dl>
            {data.repositoriesAvailable === false && <p className="scope-note">Public repository information is temporarily unavailable.</p>}
            <div className="activity-extras" hidden={data.repositoriesAvailable === false}>
              <div>
                <h3>Languages across repositories</h3>
                {data.languages.length ? (
                  <ul>
                    {data.languages.slice(0, 5).map((language) => (
                      <li key={language.name}>
                        {language.name} — {language.repositories}{" "}
                        {language.repositories === 1
                          ? "repository"
                          : "repositories"}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="scope-note">No language data available.</p>
                )}
                <p className="scope-note">
                  Primary language of up to 100 most recently pushed, public,
                  owned, non-fork repositories ({data.repositoriesAnalyzed}{" "}
                  analyzed). Repository count, not proficiency.
                </p>
              </div>
              <div>
                <h3>Recently pushed repositories</h3>
                {data.recentRepositories.length ? (
                  <ul>
                    {data.recentRepositories.map((repo) => (
                      <li key={repo.url}>
                        <a href={repo.url} target="_blank" rel="noreferrer">
                          {repo.name} ↗
                        </a>{" "}
                        · {repo.pushedAt.slice(0, 10)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="scope-note">
                    No recent public repository pushes.
                  </p>
                )}
              </div>
            </div>
            <p className="scope-note">
              {data.stale ? "Showing cached data. " : ""}Updated{" "}
              {new Date(data.fetchedAt).toLocaleString()} · Contribution days
              use UTC. Streaks are limited to the displayed period. Private repository details are excluded.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
