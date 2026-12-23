import FluidText from "./fluid/FluidText";
import { PageHeading } from "./Editorial";
import { stackCategories } from "./data/capabilities";
import { guideContextSlug } from "../features/undocumented/bitGuideRegistry";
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
        data-bit-context="stack"
      >
        {stackCategories.map((category, index) => (
          <article key={category.title} data-bit-context={`stack:${guideContextSlug(category.title)}`}>
            <FluidText as="p" mode="block" className="eyebrow">0{index + 1} / Toolkit</FluidText>
            <FluidText as="h2" mode="word">{category.title}</FluidText>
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
