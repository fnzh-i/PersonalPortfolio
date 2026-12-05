import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ContributionDay } from "../../services/github";
export default function ContributionHeatmap({
  weeks,
}: {
  weeks: { contributionDays: ContributionDay[] }[];
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [detail, setDetail] = useState(
    "Select a day to explore contribution activity. Use arrow keys to move between days.",
  );
  const days = weeks.flatMap((week) => week.contributionDays);
  const lastDate = days.at(-1)?.date;
  useEffect(() => {
    if (scroll.current) scroll.current.scrollLeft = scroll.current.scrollWidth;
  }, [lastDate]);
  const describe = (day: ContributionDay) =>
    `${day.contributionCount} ${day.contributionCount === 1 ? "contribution" : "contributions"} on ${new Date(`${day.date}T00:00:00Z`).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}`;
  const move = (event: KeyboardEvent<HTMLButtonElement>, date: string) => {
    const index = days.findIndex((day) => day.date === date);
    const offsets: Record<string, number> = {
      ArrowRight: 7,
      ArrowLeft: -7,
      ArrowDown: 1,
      ArrowUp: -1,
      Home: -index,
      End: days.length - 1 - index,
    };
    if (!(event.key in offsets)) return;
    event.preventDefault();
    const target =
      days[Math.max(0, Math.min(days.length - 1, index + offsets[event.key]))];
    scroll.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${target.date}"]`)
      ?.focus();
  };
  return (
    <>
      <div
        className="calendar-scroll"
        ref={scroll}
        role="group"
        aria-label="Contribution calendar. Scroll horizontally for earlier weeks."
      >
        <div className="calendar">
          {weeks.map((week, index) => {
            const monthStart =
              week.contributionDays.find((day) => day.date.endsWith("-01")) ??
              (index === 0 ? week.contributionDays[0] : undefined);
            return (
              <div
                className="calendar-week"
                key={week.contributionDays[0]?.date ?? index}
              >
                <span className="month-label">
                  {monthStart &&
                    new Date(`${monthStart.date}T00:00:00Z`).toLocaleDateString(
                      "en",
                      { month: "short", timeZone: "UTC" },
                    )}
                </span>
                {Array.from({ length: 7 }, (_, weekday) => {
                  const day = week.contributionDays.find(
                    (d) => d.weekday === weekday,
                  );
                  return day ? (
                    <button
                      key={weekday}
                      type="button"
                      className="contribution-cell"
                      data-level={day.contributionLevel}
                      data-date={day.date}
                      tabIndex={(active ?? lastDate) === day.date ? 0 : -1}
                      aria-label={describe(day)}
                      title={describe(day)}
                      onFocus={() => {
                        setActive(day.date);
                        setDetail(describe(day));
                      }}
                      onMouseEnter={() => setDetail(describe(day))}
                      onClick={() => {
                        setActive(day.date);
                        setDetail(describe(day));
                      }}
                      onKeyDown={(event) => move(event, day.date)}
                    />
                  ) : (
                    <span key={weekday} className="calendar-placeholder" />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <p className="calendar-detail" aria-live="polite">
        {detail}
      </p>
      <div
        className="calendar-legend"
        aria-label="Contribution intensity from less to more"
      >
        Less{" "}
        {Array.from({ length: 5 }, (_, i) => (
          <span className="legend-tile" data-level={i} key={i} />
        ))}{" "}
        More
      </div>
    </>
  );
}
