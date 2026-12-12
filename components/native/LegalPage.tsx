import { Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import { CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function LegalPage({ content, route }: NativeRouteProps) {
  const first = content.sections?.[0]?.id ?? "policy";
  return (
    <>
      <a className="skip" href={`#${first}`}>Skip to content</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <Section
          id="policy"
          title={content.h1}
          aside={
            <figure className="vt-aside-figure">
              <figcaption>{content.h1}</figcaption>
              <p>The details below are the rules for this site. Contact is linked from the footer.</p>
            </figure>
          }
        >
          <p className="vt-prose">{renderCopy(content.heroText)}</p>
        </Section>
        <CopySections sections={content.sections ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
