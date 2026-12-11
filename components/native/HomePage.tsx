"use client";

import { useEffect, useState } from "react";
import { Closing, HeroTool, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { HumTool } from "@/components/tools/HumTool";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

type CatalogPlan = {
  id: string;
  amount_usd: number;
  interval: string;
  intro_amount_usd?: number;
  intro_period_months?: number;
};

function money(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function planLine(plan: CatalogPlan): string {
  const period = plan.interval === "year" ? "a year" : "a month";
  const regular = `${money(plan.amount_usd)} ${period}`;
  if (typeof plan.intro_amount_usd === "number") {
    const months = plan.intro_period_months ?? 1;
    const introPeriod = months === 1 ? "your first month" : `your first ${months} months`;
    return `${money(plan.intro_amount_usd)} ${introPeriod}, then ${regular}`;
  }
  return regular;
}

function planName(id: string): string {
  if (id.startsWith("plus")) return id.includes("annual") ? "Plus annual" : "Plus";
  if (id.startsWith("studio")) return id.includes("annual") ? "Studio annual" : "Studio";
  return id;
}

function FreeStop() {
  const [plans, setPlans] = useState<CatalogPlan[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/pay/status")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { catalog?: CatalogPlan[] } | null) => {
        if (!live || !Array.isArray(body?.catalog)) return;
        setPlans(body.catalog.filter((plan) => typeof plan.amount_usd === "number" && plan.id));
      })
      .catch(() => {
        if (live) setPlans([]);
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <Section id="when-free-stops" title="When the free tier stops">
      <p className="vt-prose">
        A free take is made on this device, with no sign-in, and stops at 20 seconds. Sixty seconds, a saved song and a cleaner cloud result are a paid plan. Paid plans are not open yet.
      </p>
      {plans && plans.length > 0 ? (
        <ul className="vt-cards">
          {plans.map((plan) => (
            <li key={plan.id}>
              <h3>{planName(plan.id)}</h3>
              <p>{planLine(plan)}. Coming soon.</p>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="vt-prose">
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
        <HeroTool id="convert" title={content.h1} lead={renderCopy(content.heroText)}>
          <HumTool id="hum-to-instrument" capability="hum-to-instrument" />
        </HeroTool>
        <CopySections sections={lead} />
        <FreeStop />
        <CopySections sections={rest} />
        <CopyFaq faq={content.faq ?? []} />
        <Closing
          id="start-again"
          title="Convert this hum"
          line="Record or drop a take, hear the instrument, then download the MIDI."
          action={<a className="vt-back" href="#convert">{content.ctas?.[0]?.label ?? "Convert my hum"}</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
