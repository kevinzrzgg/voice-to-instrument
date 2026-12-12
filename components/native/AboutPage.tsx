import { Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import { CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function AboutPage({ content, route }: NativeRouteProps) {
  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <Section
          id="about"
          title={content.h1}
          aside={
            <figure className="vt-aside-figure">
              <figcaption>Independent site</figcaption>
              <p>Not affiliated with the other tools named here. Pages were read on 10 Dec 2026.</p>
            </figure>
          }
        >
          <p className="vt-prose">{renderCopy(content.heroText)}</p>
          <p>
            <a className="vt-back" href="/">Convert my hum</a>
          </p>
        </Section>
        <CopySections sections={content.sections ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
