export default function HeroPortrait() {
  return (
    <figure className="hero-portrait">
      <div className="figure-label">
        <span>FIG. 01 — THE PERSON BEHIND FN.SH</span>
        <span aria-hidden="true">↗</span>
      </div>
      <div className="hero-portrait-media">
        <img
          src="/images/evert-matias-default.png"
          alt="Evert Matthew Matias"
          width="1086"
          height="1448"
          fetchPriority="high"
          decoding="async"
        />
        <img
          className="hero-portrait-hover"
          src="/images/evert-matias-hover.png"
          alt=""
          aria-hidden="true"
          width="1086"
          height="1448"
          fetchPriority="low"
          decoding="async"
        />
      </div>
      <figcaption>
        <span>EVERT MATTHEW MATIAS</span>
        <span className="accent">MANILA, PH ↗</span>
      </figcaption>
    </figure>
  );
}
