import { HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function HumToPianoPage({ content, route }: NativeRouteProps) {
  return (
    <>
      <a className="skip" href="#piano">Skip to the piano converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="piano" title={content.h1} lead={content.heroText}>
          <HumTool id="piano-tool" capability="hum-to-piano" pianoOnly />
        </HeroTool>
        <CopySections sections={content.sections ?? []} />
        <Section id="start-again">
          <p>
            <a className="vt-back" href="#piano">
              {content.ctas?.[0]?.label ?? "Convert to piano"}
            </a>
          </p>
          {content.description ? <p className="vt-prose">{renderCopy(content.description)}</p> : null}
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
