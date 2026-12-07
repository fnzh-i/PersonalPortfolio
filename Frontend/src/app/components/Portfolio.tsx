import { Link } from "react-router";
import BitAnchor from "./mascot/BitAnchor";
import FeaturedProjects from "./FeaturedProjects";
import HeroPortrait from "./HeroPortrait";
import LivePresence from "./presence/LivePresence";
import Capabilities from "./Capabilities";
import { Experience, SectionHeading } from "./Editorial";
import GitHubActivity from "./github/GitHubActivity";
export default function Portfolio() {
  return (
    <div className="container">
      <section
        className="hero"
        id="introduction"
        data-scroll-label="Introduction"
        tabIndex={-1}
      >
        <div className="hero-topline eyebrow">
          <span>00 / INTRODUCTION — INDEPENDENT THINKING. CONNECTED SYSTEMS.</span>
          <span>MAKATI, PH / 14.56° N, 121.02° E</span>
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
              I build modern web applications, native iOS apps, and reliable
              backend systems.
            </p>
            <div className="hero-actions">
              <Link className="button primary" to="#selected-work">
                View my work <span aria-hidden="true">↘</span>
              </Link>
              <Link className="button" to="/about">
                The person behind it <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="bit-portrait-anchor" data-bit-anchor="portrait" aria-hidden="true"/>
            <HeroPortrait />
          </div>
        </div>
        <LivePresence />
        <div className="hero-bottom eyebrow">
          <span>SOFTWARE ENGINEERING / DESIGN / RESEARCH</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </section>
      <FeaturedProjects />
      <section
        className="section"
        id="capabilities"
        data-scroll-label="Capabilities"
        tabIndex={-1}
      >
        <SectionHeading
          number="02"
          label="Technical capabilities"
          title="From pixels to protocols."
          href="/skills"
          link="My capabilities"
          bitAnchor="technical-capabilities-heading"
        />
        <Capabilities />
      </section>
      <GitHubActivity />
      <Experience />
      <section
        className="about-preview section"
        id="about-me"
        data-scroll-label="About me"
        tabIndex={-1}
      >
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
        <BitAnchor id="about-rest" className="bit-about-anchor"/>
      </section>
    </div>
  );
}
