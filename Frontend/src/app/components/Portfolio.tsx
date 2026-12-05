import { Link } from "react-router";
import FeaturedProjects from "./FeaturedProjects";
import HeroPortrait from "./HeroPortrait";
import LivePresence from "./presence/LivePresence";
import Capabilities from "./Capabilities";
import { Experience, SectionHeading } from "./Editorial";
import GitHubActivity from "./github/GitHubActivity";
export default function Portfolio() {
  return (
    <div className="container">
      <section className="hero">
        <div className="hero-topline eyebrow">
          <span>INDEPENDENT THINKING. CONNECTED SYSTEMS.</span>
          <span>MANILA, PH / 14.60° N, 120.98° E</span>
        </div>
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow hero-intro">Hello, I’m</p>
            <h1>
              EVERT
              <br />
              MATTHEW
              <br />
              MATIAS<span className="accent">.</span>
            </h1>
            <p className="hero-role">
              FULL STACK
              <br className="mobile-break" /> SOFTWARE ENGINEER
            </p>
            <p className="hero-description">
              Engineering reliable systems, scalable APIs, and thoughtful
              digital experiences.
            </p>
            <div className="hero-actions">
              <a className="button primary" href="#selected-work">
                View my work <span aria-hidden="true">↘</span>
              </a>
              <Link className="button" to="/about">
                The person behind it <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <HeroPortrait />
            <LivePresence />
          </div>
        </div>
        <div className="hero-bottom eyebrow">
          <span>SOFTWARE ENGINEERING / DESIGN / RESEARCH</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </section>
      <FeaturedProjects />
      <section className="section">
        <SectionHeading
          number="02"
          label="Technical capabilities"
          title="From pixels to protocols."
          href="/skills"
          link="My capabilities"
        />
        <Capabilities />
      </section>
      <GitHubActivity />
      <Experience />
      <section className="about-preview section">
        <p className="eyebrow">05 / Beyond the code</p>
        <div>
          <h2>
            Curiosity is
            <br />
            the starting point.
          </h2>
          <p>
            I’m Evert, a self-taught engineer and Computer Science student in
            the Philippines. I care about how things work, and how to make them
            work better.
          </p>
          <Link className="text-link" to="/about">
            More about me ↗
          </Link>
        </div>
      </section>
    </div>
  );
}
