export default function HeroPortrait() {
  return (
    <figure className="hero-portrait">
      <div className="figure-label">
        <span>FIG. 01 — THE PERSON BEHIND FN.SH</span>
        <span aria-hidden="true">↗</span>
      </div>
      <img
        src="https://avatars.githubusercontent.com/u/198473281?v=4"
        alt="Evert Matthew Matias"
        width="460"
        height="460"
        fetchPriority="high"
        decoding="async"
      />
      <figcaption>
        <span>EVERT MATTHEW MATIAS</span>
        <span className="accent">MANILA, PH ↗</span>
      </figcaption>
    </figure>
  );
}
