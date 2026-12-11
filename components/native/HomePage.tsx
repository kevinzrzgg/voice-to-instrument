import type { NativeRouteProps } from "./registry";
import { PageFrame } from "@/components/site/SiteChrome";
import { prose, type Section } from "@/lib/prose";
import { uiStringsFor } from "@/lib/ui-strings";
import { HumToInstrument } from "@/components/tools/HumToInstrument";

function Prose({ text }: { text: string }) {
  const paragraphs = text.split(/\n+/);
  return <>{paragraphs.map((p, i) => <p key={i}>{prose(p)}</p>)}</>;
}

function SectionBody({ s }: { s: Section }) {
  if (s.steps) {
    return (
      <ol className="vt-steps">
        {s.steps.map((st) => (
          <li key={st.title}>
            <h3>{st.title}</h3>
            <p>{prose(st.body)}</p>
          </li>
        ))}
      </ol>
    );
  }
  if (s.table) {
    return (
      <div className="vt-table-wrap">
        <table>
          {s.table.caption ? <caption>{s.table.caption}</caption> : null}
          <thead>
            <tr>
              {s.table.columns.map((c) => (
                <th key={c} scope="col">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.table.rows.map((r, i) => (
              <tr key={i}>
                {r.cells.map((cell, k) => (k === 0 ? <th key={k} scope="row">{cell}</th> : <td key={k}>{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (s.items) {
    return (
      <ul className="vt-cards">
        {s.items.map((it) => (
          <li key={it.title}>
            <h3>{it.title}</h3>
            <p>{prose(it.body)}</p>
          </li>
        ))}
      </ul>
    );
  }
  return null;
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections as Section[];
  return (
    <PageFrame config={config} path="/">
      <div className="vt-container vt-hero">
        <h1>{content.h1}</h1>
        <p className="vt-lede">{prose(content.heroText)}</p>
      </div>
      <div className="vt-container" id="tool" data-tool-section="hum-to-instrument" data-capability="hum-to-instrument" data-operation="tool-spec" data-state="idle" data-tool-id="hum-to-instrument">
        <HumToInstrument strings={t} language={config.language} />
      </div>
      {sections.map((s) => (
        <section key={s.id} id={s.id} className={`vt-container vt-section${s.id === "closing" ? " vt-closing-wrap" : ""}`} aria-labelledby={`${s.id}-h`}>
          {s.id === "closing" ? (
            <div className="vt-closing vt-section">
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              <Prose text={s.body} />
              <p style={{ marginTop: "var(--space-5)" }}>
                <a className="btn btn-primary" href="#tool">
                  {t.closingAction}
                </a>
              </p>
            </div>
          ) : (
            <>
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              <div className="vt-body">
                <Prose text={s.body} />
              </div>
              <SectionBody s={s} />
            </>
          )}
        </section>
      ))}
      {content.faq?.length ? (
        <section className="vt-container vt-section" aria-labelledby="faq-h">
          <h2 id="faq-h">{t.faqTitle}</h2>
          <div className="vt-faq">
            {content.faq.map((f) => (
              <div key={f.question}>
                <h3>{f.question}</h3>
                <p>{prose(f.answer)}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </PageFrame>
  );
}
