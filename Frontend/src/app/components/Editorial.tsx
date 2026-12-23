import FluidText from "./fluid/FluidText";
import CollaborationAction from "../features/undocumented/CollaborationAction";
import { config as discoveriesConfig } from "../features/undocumented/config";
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
        <FluidText as="p" mode="block" className="eyebrow">
          {number} / {label}
        </FluidText>
        <FluidText as="h2" mode="word">{title}</FluidText>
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
    <header className="page-heading" data-bit-context="page-heading">
      <FluidText as="p" mode="block" className="eyebrow">
        {number} / {label}
      </FluidText>
      <FluidText as="h1" mode="word">
        {title}
        <span className="accent">.</span>
      </FluidText>
      <FluidText as="p" mode="line" className="lede">{description}</FluidText>
    </header>
  );
}
export function Contact() {
  return (
    <section
      id="contact"
      data-bit-context="contact"
      data-scroll-label="Contact"
      tabIndex={-1}
      className="contact-section container"
      aria-labelledby="contact-title"
    >
      <div className="contact-top">
        <FluidText as="p" mode="block" className="eyebrow">
          {discoveriesConfig.contact.available ? "Available for work · Makati, PH" : "Makati, PH"}
        </FluidText>
        <FluidText as="p" mode="line">
          Have a project, opportunity, or technical
          <br className="desktop-break" /> challenge in mind? Let’s connect.
        </FluidText>
      </div>
      <a className="contact-title" href={`mailto:${CONTACT_EMAIL}`}>
        <FluidText as="h2" mode="word" id="contact-title">
          LET’S BUILD
          <br />
          SOMETHING<span className="accent">.</span>
        </FluidText>
      </a>
      <a className="contact-arrow" href={`mailto:${CONTACT_EMAIL}`} aria-label="Get in touch by email">
        <span aria-hidden="true">↗</span>
      </a>
      <CollaborationAction/>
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
      <BitAnchor id="contact-final" className="bit-contact-anchor"/>
    </section>
  );
}
export function Experience() {
  return (
    <section
      className="experience section"
      id="experience"
      data-bit-context="experience"
      data-scroll-label="Experience & education"
      tabIndex={-1}
      aria-labelledby="experience-title"
    >
      <div className="section-heading">
        <div>
          <FluidText as="p" mode="block" className="eyebrow">04 / Experience & education</FluidText>
          <FluidText as="h2" mode="word" id="experience-title">
            Always building.
            <br />
            Always learning.
          </FluidText>
        </div>
      </div>
      <div className="timeline">
        <article data-bit-context="experience:crowdsource">
          <FluidText as="p" mode="block" className="eyebrow">
            Sep — Dec 2026
            <br />
            On-the-job training
          </FluidText>
          <div>
            <FluidText as="h3" mode="word">
              Crowdsource Innovative
              <br />
              Solutions Inc.
            </FluidText>
            <FluidText as="p" mode="line" className="experience-role">IT Automation Intern</FluidText>
            <FluidText as="p" mode="line">
              Supported web interfaces, database queries, and workflow
              automation. Tested scoped changes in staging and documented
              verification results for technical review.
            </FluidText>
            <ul className="tool-list">
              <li>PostgreSQL</li>
              <li>n8n</li>
              <li>APIs</li>
              <li>Git</li>
            </ul>
          </div>
          <BitAnchor id="experience-crowdsource" className="bit-experience-anchor"/>
        </article>
        <article data-bit-context="experience:alphaexplora">
          <FluidText as="p" mode="block" className="eyebrow">
            Apr — Jul 2026
            <br />
            On-the-job training
          </FluidText>
          <div>
            <FluidText as="h3" mode="word">AlphaExplora</FluidText>
            <FluidText as="p" mode="line" className="experience-role">Full-Stack Developer</FluidText>
            <FluidText as="p" mode="line">
              Trained in full-stack development in a
              professional IT services environment, with mentorship in technical
              and soft skills and exposure to industry workflows and the IT
              delivery lifecycle.
            </FluidText>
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
        <article data-bit-context="experience:fullstack">
          <FluidText as="p" mode="block" className="eyebrow">2022 — Present</FluidText>
          <div>
            <FluidText as="h3" mode="word">Full-Stack Developer</FluidText>
            <FluidText as="p" mode="line">
              Building web products, APIs, and database-driven client software
              solutions.
            </FluidText>
          </div>
          <BitAnchor id="experience-fullstack" className="bit-experience-anchor"/>
        </article>
        <article data-bit-context="experience:education">
          <FluidText as="p" mode="block" className="eyebrow">In progress</FluidText>
          <div>
            <FluidText as="h3" mode="word">Philippine Christian University–Manila</FluidText>
            <FluidText as="p" mode="line">
              Pursuing a Bachelor of Science in Computer Science in the
              Philippines. Connecting academic theory with practical software
              development.
            </FluidText>
          </div>
          <BitAnchor id="experience-education" className="bit-experience-anchor"/>
        </article>
      </div>
    </section>
  );
}
