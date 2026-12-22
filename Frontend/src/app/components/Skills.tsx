import { PageHeading } from "./Editorial";
import Capabilities from "./Capabilities";
export default function Skills() {
  return (
    <div className="container">
      <PageHeading
        number="02"
        label="Skills & capabilities"
        title="Ideas into working systems"
        description="A practical approach to building software, from the first interaction to the data underneath."
      />
      <section className="section" data-bit-context="capabilities">
        <Capabilities />
      </section>
      <section className="principles section" data-bit-context="engineering-principles">
        <p className="eyebrow">Engineering approach</p>
        <div>
          <h2>Built with intention.</h2>
          <p>
            Fast interfaces, reliable APIs, and clear architecture. I approach
            each layer as part of a connected system, with maintainability,
            performance, and testing built into the work.
          </p>
          <ul className="principle-list">
            <li>
              <span>01</span> Responsive, component-driven interfaces
            </li>
            <li>
              <span>02</span> Clear API contracts and authentication
            </li>
            <li>
              <span>03</span> Thoughtful data organization
            </li>
            <li>
              <span>04</span> Testing and performance review
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
