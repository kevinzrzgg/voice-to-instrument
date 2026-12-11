import { Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";

export function InteriorPage({ content, route }: NativeRouteProps) {
  const sections = content.sections ?? [];
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <h1>{content.h1}</h1>
        {content.heroText ? <p>{renderCopy(content.heroText)}</p> : null}
        {sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            <p>{renderCopy(section.body)}</p>
          </Section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
