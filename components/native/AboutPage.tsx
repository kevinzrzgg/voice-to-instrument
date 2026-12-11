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
        <Section id="about" title={content.h1}>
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
