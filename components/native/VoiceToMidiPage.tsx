"use client";

import { HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function VoiceToMidiPage({ content, route }: NativeRouteProps) {
  const updated = typeof content.updated === "string"
    ? content.updated
    : typeof content.schema?.dateModified === "string"
      ? content.schema.dateModified
      : "";
  const dateTime = typeof content.schema?.dateModified === "string" ? content.schema.dateModified : "2026-12-11";
  return (
    <>
      <a className="skip" href="#midi">Skip to the MIDI converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="midi" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool id="midi-tool" capability="hum-to-instrument" midiOnly />
        </HeroTool>
        {updated ? (
          <p className="ss-container vt-prose">Updated <time dateTime={dateTime} itemProp="dateModified">{updated}</time>.</p>
        ) : null}
        <nav className="ss-container" aria-label="On this page">
          {(content.sections ?? []).map((section) => (
            <a key={section.id} href={`#${section.id}`}>{section.title}</a>
          ))}
          {(content.faq ?? []).length ? <a href="#faq">FAQ</a> : null}
        </nav>
        <CopySections sections={content.sections ?? []} />
        <CopyFaq faq={content.faq ?? []} />
        <Section id="start-again">
          <p>
            <a className="vt-back" href="#midi">
              {content.ctas?.[0]?.label ?? "Make the MIDI file"}
            </a>
          </p>
          <p className="vt-prose">
            Want piano notes instead of a file for a music app? <a href="/hum-to-piano/">Hum to piano</a> writes the same melody as notes you can play.
          </p>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
