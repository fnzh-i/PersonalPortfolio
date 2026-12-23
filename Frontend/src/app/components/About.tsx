import { Link } from "react-router";
import { Experience, PageHeading } from "./Editorial";
import Capabilities from "./Capabilities";
export default function About() {
  return (
    <div className="container">
      <PageHeading
        number="01"
        label="Profile / Evert Matthew Matias"
        title="A curious mind. A builder at heart"
        description="Full Stack Software Engineer. Computer Science student. Based in the Philippines."
      />
      <section className="about-profile section" data-bit-context="profile">
        <figure className="portrait">
          <img
            src="https://avatars.githubusercontent.com/u/198473281?v=4"
            alt="Evert Matthew Matias"
            width="460"
            height="460"
          />
          <figcaption className="eyebrow">
            EVERT MATTHEW MATIAS / MAKATI, PH
          </figcaption>
        </figure>
        <div className="profile-copy">
          <p className="eyebrow">The person behind FN.SH</p>
          <h2>
            Understanding
            <br />
            the whole system.
          </h2>
          <p>
            My software journey started with curiosity: understanding how web
            applications handle data flow from interactive frontends down to the
            backend database layers. As a self-taught engineer pursuing a CS
            degree in the Philippines, I specialize in engineering complete web
            ecosystems.
          </p>
          <p>
            Being based in the Philippines has shaped my perspective on
            efficiency and resilience. In an environment where connectivity and
            resources can be volatile, I learned to prioritize software that is
            lightweight and durable.
          </p>
          <p>
            My interests lie in the invisible side of technology: networking
            protocols, database optimization, and cloud-native infrastructure. I
            build modern component-driven interfaces alongside REST APIs,
            authentication workflows, and backend services. Native Apple apps,
            secure release engineering, and developer automation are part of that work, too.
          </p>
          <Link className="text-link" to="/projects">
            Explore what I’m building ↗
          </Link>
        </div>
      </section>
      <section className="section" data-bit-context="capabilities">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Approach / End to end</p>
            <h2>Clarity at every layer.</h2>
          </div>
        </div>
        <Capabilities />
      </section>
      <Experience />
    </div>
  );
}
