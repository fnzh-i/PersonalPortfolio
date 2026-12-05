import { PageHeading } from "./Editorial";
import { stackCategories } from "./data/capabilities";
export default function TechStack() {
  return (
    <div className="container">
      <PageHeading
        number="03"
        label="Tools & technologies"
        title="The working toolkit"
        description="Languages, frameworks, and infrastructure across the application lifecycle. Chosen to suit the problem."
      />
      <section
        className="stack-grid section"
        aria-label="Technology categories"
      >
        {stackCategories.map((category, index) => (
          <article key={category.title}>
            <p className="eyebrow">0{index + 1} / Toolkit</p>
            <h2>{category.title}</h2>
            <ul>
              {category.items.map((item) => (
                <li key={item}>
                  <span>{item}</span>
                  <span aria-hidden="true">↗</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </div>
  );
}
