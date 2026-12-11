import { Section } from "@/components/Layout";
import { renderCopy } from "@/lib/copy";
import type { PageContent, PageSection } from "@/lib/content";

export function CopySection({ section }: { section: PageSection }) {
  return (
    <Section id={section.id} title={section.title}>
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
      {section.table ? (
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
  return (
    <Section id="faq" title={title}>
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
