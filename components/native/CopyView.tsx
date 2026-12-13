import type { ReactNode } from "react";
import { Section } from "@/components/Layout";
import { renderCopy } from "@/lib/copy";
import type { PageContent, PageSection } from "@/lib/content";
import { imageDerivatives } from "@/lib/images";

function sectionTable(section: PageSection): ReactNode {
  if (!section.table) return null;
  return (
    <div className="vt-table-wrap">
      <table>
        {section.table.caption ? <caption>{section.table.caption}</caption> : null}
        <thead>
          <tr>
            {section.table.columns.map((column) => (
              <th key={column} scope="col">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {section.table.rows.map((row) => (
            <tr key={row.cells.join("|")}>
              {row.cells.map((cell, index) => (
                <td key={`${section.table?.columns[index] ?? index}-${cell}`}>{renderCopy(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function sectionFigure(section: PageSection): ReactNode {
  if (section.image) {
    const derived = imageDerivatives(section.image.src);
    return (
      <figure className="vt-aside-figure vt-aside-figure-photo">
        <picture>
          {derived?.sources.map((source) => (
            <source key={source.type} type={source.type} srcSet={source.srcSet} />
          ))}
          <img
            src={section.image.src}
            alt={section.image.alt}
            width={derived?.width}
            height={derived?.height}
            loading="lazy"
          />
        </picture>
        {section.image.caption ? <figcaption>{section.image.caption}</figcaption> : null}
        {section.image.sourceUrl ? (
          <p>
            Photo: <a href={section.image.sourceUrl} rel="noopener">{section.image.credit ?? "source"}</a>
          </p>
        ) : null}
      </figure>
    );
  }
  const bars = section.items?.length || section.steps?.length || 3;
  return (
    <figure className="vt-aside-figure">
      <svg viewBox="0 0 240 88" width="240" height="88" role="img" aria-label={section.title}>
        {Array.from({ length: Math.min(bars, 6) }, (_, index) => (
          <rect key={index} x={12 + index * 38} y={72 - ((index * 13 + 22) % 52)} width="22" height={(index * 13 + 22) % 52} fill="#1e3a6e" />
        ))}
      </svg>
      <figcaption>{section.title}</figcaption>
      <p>{bars} points in this section</p>
    </figure>
  );
}

export function CopySection({ section }: { section: PageSection }) {
  const aside = sectionTable(section) ?? sectionFigure(section);
  return (
    <Section id={section.id} title={section.title} aside={aside ?? undefined}>
      {section.body ? <p className="vt-prose">{renderCopy(section.body)}</p> : null}
      {section.steps?.length ? (
        <ol className="vt-steps">
          {section.steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{renderCopy(step.body)}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {section.items?.length ? (
        <ul className="vt-cards">
          {section.items.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{renderCopy(item.body)}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}

export function CopySections({ sections }: { sections: PageSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <CopySection key={section.id} section={section} />
      ))}
    </>
  );
}

export function CopyFaq({ faq, title = "FAQ" }: { faq: NonNullable<PageContent["faq"]>; title?: string }) {
  if (!faq.length) return null;
  const lead = faq[0];
  return (
    <Section
      id="faq"
      title={title}
      aside={
        <figure className="vt-aside-figure">
          <figcaption>{lead.question}</figcaption>
          <p>{renderCopy(lead.answer)}</p>
        </figure>
      }
    >
      <div className="vt-faq">
        {faq.map((item) => (
          <article key={item.question}>
            <h3>{item.question}</h3>
            <p>{renderCopy(item.answer)}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}
