"use client";

import { HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

function FreeStop() {
  return (
    <Section
      id="when-free-stops"
      title="When the free tier stops"
      aside={
        <figure className="vt-aside-figure">
          <figcaption>Free on this device</figcaption>
          <p>20 seconds, no sign-in. Longer takes and a saved song are on the pricing page.</p>
        </figure>
      }
    >
      <p className="vt-prose">
        A free take is made on this device, with no sign-in, and stops at 20 seconds. A longer take, a saved song and a cleaner cloud result are a paid plan. Paid plans are not open yet.{" "}
        <a href="/pricing/">See plans</a>
      </p>
    </Section>
  );
}

export function HomePage({ content, route }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const stopAt = sections.findIndex((section) => section.id === "check-then-download");
  const lead = stopAt >= 0 ? sections.slice(0, stopAt + 1) : sections;
  const rest = stopAt >= 0 ? sections.slice(stopAt + 1) : [];
  return (
    <>
      <a className="skip" href="#convert">Skip to converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <div data-operation="page">
        <HeroTool id="convert" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool id="hum-to-instrument" capability="hum-to-instrument" />
        </HeroTool>
        <CopySections sections={lead} />
        <FreeStop />
        <CopySections sections={rest} />
        <CopyFaq faq={content.faq ?? []} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
