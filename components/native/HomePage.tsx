"use client";

import { Closing, HeroTool } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function HomePage({ content, route }: NativeRouteProps) {
  return (
    <>
      <a className="skip" href="#convert">Skip to converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="convert" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool id="hum-to-instrument" capability="hum-to-instrument" />
        </HeroTool>
        <nav className="ss-container vt-pagenav" aria-label="On this page">
          <a href="#instruments">Instruments</a>
          <a href="#free-length">Free length</a>
          <a href="#what-you-get">What you get back</a>
          <a href="#not-arranger">Not an arranger</a>
          <a href="#compare">Compare</a>
          <a href="#faq">FAQ</a>
        </nav>
        <CopySections sections={content.sections ?? []} />
        <CopyFaq faq={content.faq ?? []} />
        <Closing
          id="convert-again"
          title="Convert another line"
          line="Every take is free and stays on your device — the next one is one press away."
          action={<a className="ss-primary" href="#convert">Back to the tool</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
