import { HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function HomePage({ content, route }: NativeRouteProps) {
  return (
    <>
      <a className="skip" href="#convert">Skip to the converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="convert" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool id="convert-tool" capability="hum-to-instrument" />
        </HeroTool>
        <CopySections sections={content.sections ?? []} />
        <Section id="start-again">
          <p>
            <a className="vt-back" href="#convert">
              {content.ctas?.[0]?.label ?? "Convert my hum"}
            </a>
          </p>
          {content.description ? <p className="vt-prose">{renderCopy(content.description)}</p> : null}
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
