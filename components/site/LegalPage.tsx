import type { ReactNode } from "react";
import type { NativeRouteProps } from "@/components/native/registry";
import { PageFrame } from "@/components/site/SiteChrome";
import { Body, PageHero, SectionParts, type Loose } from "@/components/site/Blocks";

type Props = NativeRouteProps & { path: string; updated?: string };

// A policy page: a reading column with its sections listed at the top, so a
// visitor jumps to the clause they came for.
export function LegalPage({ content, config, path, updated }: Props) {
  const sections = (content.sections ?? []) as unknown as Loose[];
  return (
    <PageFrame config={config} path={path}>
      <div className="vt-container vt-in-page vt-in-legal">
        <PageHero title={content.h1} text={content.heroText} />
        {updated ? (
          <p className="vt-in-updated">
            <time dateTime={updated}>{updated}</time>
          </p>
        ) : null}
        <nav className="vt-in-index" aria-label="On this page">
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        {sections.map((s) => (
          <section className="vt-in-sec" key={s.id} id={s.id}>
            <h2>{s.title}</h2>
            <Body s={s} />
            <SectionParts s={s} />
          </section>
        ))}
      </div>
    </PageFrame>
  );
}

export function dated(date: string | undefined, body: ReactNode) {
  return { date, body };
}
