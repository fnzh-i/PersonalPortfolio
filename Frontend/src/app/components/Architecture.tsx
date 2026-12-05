export default function Architecture() {
  return (
    <figure className="architecture">
      <div className="figure-label">
        <span>FIG. 01 — SYSTEM ANATOMY</span>
        <span>↗</span>
      </div>
      <svg
        viewBox="0 0 520 460"
        role="img"
        aria-labelledby="architecture-title architecture-desc"
      >
        <title id="architecture-title">From interface to infrastructure</title>
        <desc id="architecture-desc">
          An exploded isometric system drawing connects interface, API,
          application, and data layers.
        </desc>
        <defs>
          <pattern
            id="blueprint"
            width="26"
            height="26"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M26 0H0V26"
              fill="none"
              stroke="var(--subtle-border)"
              strokeWidth=".6"
            />
          </pattern>
        </defs>
        <rect width="520" height="460" fill="url(#blueprint)" />
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        >
          <path
            strokeDasharray="4 6"
            opacity=".35"
            d="M95 124V340M260 40V255M425 124V340"
          />
          {[0, 70, 140, 210].map((y, i) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <path
                fill={i === 1 ? "var(--accent)" : "var(--background)"}
                fillOpacity={i === 1 ? ".12" : "1"}
                d="M95 124 260 40 425 124 260 208Z"
              />
              <path
                fill="var(--surface)"
                d="M95 124V142L260 226 425 142V124L260 208Z"
              />
              <path d="M260 208V226" />
              <path
                opacity=".3"
                d="M136 103 301 187M177 82 342 166M218 61 383 145M136 145 301 61M177 166 342 82M218 187 383 103"
              />
              <path
                stroke="var(--accent)"
                strokeWidth="2.5"
                d={
                  i === 0
                    ? "M177 103 260 61 343 103 260 145Z"
                    : i === 1
                      ? "M218 103 260 82 302 103 260 124Z"
                      : "M218 103 260 82 302 103V124L260 145 218 124Z"
                }
              />
            </g>
          ))}
          <path stroke="var(--accent)" strokeDasharray="3 5" d="M260 145V292" />
          <path d="M425 142H453M425 212H453M425 282H453M425 352H453" />
        </g>
        <g fill="var(--muted)" fontSize="9" fontFamily="monospace">
          <text x="457" y="145">
            UI
          </text>
          <text x="457" y="215">
            API
          </text>
          <text x="457" y="285">
            APP
          </text>
          <text x="457" y="355">
            DATA
          </text>
          <text x="20" y="430">
            01 / INTERFACE → INFRASTRUCTURE
          </text>
        </g>
      </svg>
      <figcaption>
        <span>DESIGNED AS ONE SYSTEM.</span>
        <span className="accent">FULL STACK ↗</span>
      </figcaption>
    </figure>
  );
}
