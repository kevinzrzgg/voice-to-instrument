"use client";

import { HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function VoiceToMidiPage({ content, route }: NativeRouteProps) {
  const updated = route.lastModified ?? "";
  return (
    <>
      <a className="skip" href="#midi">Skip to the MIDI converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="midi" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool
            id="midi-tool"
            capability="hum-to-piano"
            instruments={[
              { value: "piano", label: "Piano" },
              { value: "guitar", label: "Guitar" },
              { value: "bass", label: "Bass" },
            ]}
          />
        </HeroTool>
        {updated ? (
          <p className="ss-container vt-prose">Updated <time dateTime={updated} itemProp="dateModified">{updated}</time>.</p>
        ) : null}
        <nav className="ss-container" aria-label="On this page">
          <a href="#midi-tool">Record with the microphone</a>
          <a href="#one-melody">One melody, one file</a>
          <a href="#hear-first">Hear it first</a>
          <a href="#piano-notes">Piano notes to play</a>
        </nav>
        <CopySections sections={content.sections ?? []} />
        <CopyFaq faq={content.faq ?? []} />
        <p>
          <a className="vt-back" href="#midi">
            Record
          </a>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
