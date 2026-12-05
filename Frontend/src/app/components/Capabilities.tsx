import { Link } from "react-router";
import { capabilities } from "./data/capabilities";
export default function Capabilities() {
  return (
    <div className="capability-grid">
      {capabilities.map((item, i) => (
        <article key={item.title}>
          <span className="capability-number">
            0{i + 1}
            <span aria-hidden="true">↗</span>
          </span>
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          <ul className="tool-list">
            {item.tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
          <Link className="text-link capability-reference" to={item.href}>
            In practice: {item.reference} ↗
          </Link>
        </article>
      ))}
    </div>
  );
}
