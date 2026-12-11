"use client";

import { useEffect, useState } from "react";
import { HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

type CatalogPlan = { id: string; amount_usd: number; interval: string; intro_amount_usd?: number; intro_period_months?: number };

function money(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function UpgradePanel() {
  const [plans, setPlans] = useState<CatalogPlan[] | null>(null);
  useEffect(() => {
    let gone = false;
    fetch("/api/pay/status")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { catalog?: CatalogPlan[] } | null) => {
        if (!gone) setPlans(Array.isArray(body?.catalog) ? body.catalog : []);
      })
      .catch(() => {
        if (!gone) setPlans([]);
      });
    return () => {
      gone = true;
    };
  }, []);
  if (!plans?.length) return null;
  return (
    <ul className="vt-cards" aria-label="Plan prices">
      {plans.map((plan) => {
        const period = plan.interval === "year" ? "a year" : "a month";
        const intro = typeof plan.intro_amount_usd === "number" && plan.intro_amount_usd !== plan.amount_usd
          ? `${money(plan.intro_amount_usd)} for the first month, then `
          : "";
        return (
          <li key={plan.id}>
            <h3>{plan.id}</h3>
            <p>{intro}{money(plan.amount_usd)} {period}. Coming soon.</p>
          </li>
        );
      })}
    </ul>
  );
}

export function HumToPianoPage({ content, route }: NativeRouteProps) {
  const updated = typeof content.updated === "string" ? content.updated : typeof content.schema?.dateModified === "string" ? content.schema.dateModified : "";
  const after = (content.sections ?? []).filter((section) => section.id !== "not-this-page");
  const upgrade = (content.sections ?? []).find((section) => section.id === "not-this-page");
  return (
    <>
      <a className="skip" href="#piano">Skip to the piano converter</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <HeroTool id="piano" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool id="piano-tool" capability="hum-to-piano" pianoOnly />
        </HeroTool>
        {updated ? (
          <p className="ss-container vt-prose">Updated <time dateTime="2026-12-11" itemProp="dateModified">{updated}</time>.</p>
        ) : null}
        <nav className="ss-container" aria-label="On this page">
          <a href="#about">About</a>
          <a href="#worked-example">Worked example</a>
          <a href="#reading-notes">Reading notes</a>
          <a href="#before-you-play">Before you play</a>
          <a href="#not-this-page">Not this page</a>
          <a href="#get-piano-notes">Get piano notes</a>
        </nav>
        <CopySections sections={after} />
        {upgrade ? (
          <Section id={upgrade.id} title={upgrade.title}>
            {upgrade.body ? <p className="vt-prose">{renderCopy(upgrade.body)}</p> : null}
            <UpgradePanel />
            <p><a className="vt-back" href="/pricing/">Open the plans</a></p>
            <p className="vt-prose">Cancel anytime. A charge you did not mean to make is refunded when you write within 14 days of that charge. The free converter stays free.</p>
          </Section>
        ) : null}
        <CopyFaq faq={content.faq ?? []} />
        <Section id="start-again">
          <p>
            <a className="vt-back" href="#piano">
              {content.ctas?.[0]?.label ?? "Convert to piano"}
            </a>
          </p>
          <p className="vt-prose">
            Need one MIDI file to open in a music app instead of piano notes? <a href="/voice-to-midi/">Turn a hum into MIDI</a>.
          </p>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
