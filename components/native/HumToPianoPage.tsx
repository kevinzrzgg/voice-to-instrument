import { HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { uiStringsFor } from "@/lib/ui-strings";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function HumToPianoPage({ content, route }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const closing = sections.find((section) => section.id === "start-again");
  const body = sections.filter((section) => section.id !== "start-again");
  return (
    <>
      <a className="skip" href="#convert">Skip to the tool</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="convert" title={content.h1} lead={content.heroText}>
          <HumTool id="piano-tool" capability="hum-to-piano" pianoOnly strings={t} />
        </HeroTool>
        <CopySections sections={body} />
        {closing ? (
          <Section id={closing.id} title={closing.title}>
            <p className="vt-prose">{renderCopy(closing.body)}</p>
            <p><a className="vt-back" href="#convert">Convert to piano</a></p>
          </Section>
        ) : null}
        <CopyFaq faq={content.faq ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
