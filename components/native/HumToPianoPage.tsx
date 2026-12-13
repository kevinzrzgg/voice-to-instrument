"use client";

import { Closing, HeroTool } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

const UPDATED_ISO = "2026-12-13";

export function HumToPianoPage({ content, route }: NativeRouteProps) {
  const updated = typeof content.updated === "string" ? content.updated : "";
  return (
    <>
      <a className="skip" href="#piano">Skip to the piano converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="piano" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool id="piano-tool" capability="hum-to-piano" pianoOnly />
        </HeroTool>
        {updated ? (
          <p className="ss-container vt-prose">
            Updated <time dateTime={UPDATED_ISO} itemProp="dateModified">{updated}</time>.
          </p>
        ) : null}
        <nav className="ss-container vt-pagenav" aria-label="On this page">
          <a href="#hum-and-hear">Hum and hear</a>
          <a href="#note-list">Note list</a>
          <a href="#steady-melody">Steady melody</a>
          <a href="#re-record">Re-record</a>
          <a href="#midi-page">The MIDI page</a>
          <a href="#faq">FAQ</a>
        </nav>
        <CopySections sections={content.sections ?? []} />
        <CopyFaq faq={content.faq ?? []} />
        <Closing
          id="back-to-tool"
          title="Hear it again"
          line="The piano converter is on this page, free and on your device."
          action={<a className="ss-primary" href="#piano">Back to the piano converter</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
