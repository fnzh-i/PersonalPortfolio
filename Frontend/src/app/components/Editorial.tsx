import CollaborationAction from "../features/undocumented/CollaborationAction";
import { Link } from "react-router";
import BitAnchor from "./mascot/BitAnchor";
import type { BitAnchorId } from "./mascot/bitAnchors";
import { CONTACT_EMAIL } from "../config/site";
export function SectionHeading({
  number,
  label,
  title,
  href,
  link,
  bitAnchor,
}: {
  number: string;
  label: string;
  title: string;
  href?: string;
  link?: string;
  bitAnchor?: BitAnchorId;
}) {
  return (
    <div className="section-heading">
      {bitAnchor&&<BitAnchor id={bitAnchor} className={`bit-heading-anchor bit-${bitAnchor}`}/>}
      <div>
        <p className="eyebrow">
          {number} / {label}
        </p>
        <h2>{title}</h2>
      </div>
      {href && (
        <Link className="text-link" to={href}>
          {link} <span aria-hidden="true">↗</span>
        </Link>
      )}
    </div>
  );
}
export function PageHeading({
  number,
  label,
  title,
  description,
}: {
  number: string;
  label: string;
  title: string;
  description: string;
}) {
  return (
    <header className="page-heading">
      <p className="eyebrow">
        {number} / {label}
      </p>
      <h1>
        {title}
        <span className="accent">.</span>
      </h1>
      <p className="lede">{description}</p>
    </header>
  );
}
export function Contact() {
  return (
    <section
      id="contact"
      data-scroll-label="Contact"
      tabIndex={-1}
      className="contact-section container"
      aria-labelledby="contact-title"
    >
      <div className="contact-top">
        <p className="eyebrow">Let’s make it happen</p>
        <p>
          Have a project, opportunity, or technical
          <br className="desktop-break" /> challenge in mind? Let’s connect.
        </p>
      </div>
      <a className="contact-title" href={`mailto:${CONTACT_EMAIL}`}>
        <h2 id="contact-title">
          LET’S BUILD
          <br />
          SOMETHING<span className="accent">.</span>
        </h2>
        <span aria-hidden="true">↗</span>
      </a>
      <div className="contact-links">
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL} ↗</a>
        <a href="https://github.com/fnzh-i" target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
        <a
          href="https://www.linkedin.com/in/evertmatthewmatias/"
          target="_blank"
          rel="noreferrer"
        >
          LinkedIn ↗
        </a>
      </div>
      <CollaborationAction/>
      <BitAnchor id="contact-final" className="bit-contact-anchor"/>
    </section>
  );
}
export function Experience() {
  return (
    <section
      className="experience section"
      id="experience"
      data-scroll-label="Experience & education"
      tabIndex={-1}
      aria-labelledby="experience-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">04 / Experience & education</p>
          <h2 id="experience-title">
            Always building.
            <br />
            Always learning.
          </h2>
        </div>
      </div>
      <div className="timeline">
        <article>
          <p className="eyebrow">
            Sep — Dec 2026
            <br />
            On-the-job training
          </p>
          <div>
            <h3>
              Crowdsource Innovative
              <br />
              Solutions Inc.
            </h3>
            <p className="experience-role">IT Automation Intern</p>
            <p>
              Supported web interfaces, database queries, and workflow
              automation. Tested scoped changes in staging and documented
              verification results for technical review.
            </p>
            <ul className="tool-list">
              <li>PostgreSQL</li>
              <li>n8n</li>
              <li>APIs</li>
              <li>Git</li>
            </ul>
          </div>
          <BitAnchor id="experience-crowdsource" className="bit-experience-anchor"/>
        </article>
        <article>
          <p className="eyebrow">
            Apr — Jul 2026
            <br />
            On-the-job training
          </p>
          <div>
            <h3>AlphaExplora</h3>
            <p className="experience-role">Full-Stack Developer</p>
            <p>
              Trained in full-stack development in a
              professional IT services environment, with mentorship in technical
              and soft skills and exposure to industry workflows and the IT
              delivery lifecycle.
            </p>
            <ul className="tool-list">
              <li>APIs</li>
              <li>Git</li>
              <li>Activepieces</li>
              <li>Supabase</li>
              <li>Postman</li>
              <li>TypeScript</li>
            </ul>
          </div>
          <BitAnchor id="experience-alphaexplora" className="bit-experience-anchor"/>
        </article>
        <article>
          <p className="eyebrow">2022 — Present</p>
          <div>
            <h3>Full-Stack Developer</h3>
            <p>
              Building web products, APIs, and database-driven client software
              solutions.
            </p>
          </div>
          <BitAnchor id="experience-fullstack" className="bit-experience-anchor"/>
        </article>
        <article>
          <p className="eyebrow">In progress</p>
          <div>
            <h3>Philippine Christian University–Manila</h3>
            <p>
              Pursuing a Bachelor of Science in Computer Science in the
              Philippines. Connecting academic theory with practical software
              development.
            </p>
          </div>
          <BitAnchor id="experience-education" className="bit-experience-anchor"/>
        </article>
      </div>
    </section>
  );
}
