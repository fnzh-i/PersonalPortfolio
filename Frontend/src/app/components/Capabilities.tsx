import FluidText from "./fluid/FluidText";
import { Link } from "react-router";
import { capabilities } from "./data/capabilities";
import { guideContextSlug } from "../features/undocumented/bitGuideRegistry";
export default function Capabilities() {
  return (
    <div className="capability-grid">
      {capabilities.map((item, i) => (
        <article key={item.title} data-bit-context={`capability:${guideContextSlug(item.title)}`}>
          <span className="capability-number">
            0{i + 1}
            <span aria-hidden="true">↗</span>
          </span>
          <FluidText as="h3" mode="word">{item.title}</FluidText>
          <FluidText as="p" mode="line">{item.description}</FluidText>
          <ul className="tool-list">
            {item.tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
          <div className="capability-references">
            <Link className="text-link capability-reference" to={item.href}>
              In practice: {item.reference} ↗
            </Link>
            {item.secondary && <Link className="text-link capability-reference" to={item.secondary.href}>
              {item.secondary.reference} ↗
            </Link>}
          </div>
        </article>
      ))}
    </div>
  );
}
