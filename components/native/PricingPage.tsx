"use client";

import { useState } from "react";
import { Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import { CopyFaq, CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "on your device",
    featured: false,
    href: "/",
    cta: "Convert a melody",
    checkout: false,
    points: [
      "Piano, guitar and synth pad",
      "MIDI download, no sign-in",
      "The file never leaves this browser",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    price: "$1",
    period: "your first month, then $12 a month",
    featured: true,
    href: "/api/pay/checkout?plan=plus",
    cta: "Start Plus for $1",
    checkout: true,
    points: [
      "Cloud generation, a cleaner line",
      "Seven instrument sounds",
      "Longer takes than the free tool",
    ],
  },
  {
    id: "plus-annual",
    name: "Plus annual",
    price: "$10",
    period: "a month, billed $120 a year",
    featured: false,
    href: "/api/pay/checkout?plan=plus-annual",
    cta: "Start Plus annual",
    checkout: true,
    points: [
      "The same Plus allowance",
      "Save $24 against twelve months at $12",
      "Cancel before the year renews",
    ],
  },
  {
    id: "studio-annual",
    name: "Studio annual",
    price: "$24.17",
    period: "a month, billed $290 a year",
    featured: false,
    href: "/api/pay/checkout?plan=studio-annual",
    cta: "Start Studio annual",
    checkout: true,
    points: [
      "The same Studio allowance",
      "Save $58 against twelve months at $29",
      "Cancel before the year renews",
    ],
  },
  {
    id: "studio",
    name: "Studio",
    price: "$29",
    period: "a month",
    featured: false,
    href: "/api/pay/checkout?plan=studio",
    cta: "Start Studio",
    checkout: true,
    points: [
      "Fourteen instrument sounds",
      "The longest takes",
      "Priority when the queue is busy",
    ],
  },
] as const;

export function PricingPage({ content, route }: NativeRouteProps) {
  const [annual, setAnnual] = useState(false);
  const shown = PLANS.filter((plan) => (annual ? plan.id !== "plus" && plan.id !== "studio" : plan.id !== "plus-annual" && plan.id !== "studio-annual"));
  const sections = content.sections ?? [];
  const compare = sections.find((section) => section.id === "compare");
  const rest = sections.filter((section) => section.id !== "compare");
  return (
    <>
      <a className="skip" href="#plans">Skip to plans</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <Section id="plans" title={content.h1} aside={<figure className="vt-aside-figure"><figcaption>What you decide here</figcaption><p>The price, the length of the plan, and whether checkout is open are on the card you choose.</p></figure>}>
          <p className="vt-prose">{renderCopy(content.heroText)}</p>
          <div className="vt-billing" role="group" aria-label="Billing period">
            <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>Monthly</button>
            <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>Annual</button>
          </div>
          <ul className="vt-plans">
            {shown.map((plan) => (
              <li key={plan.id} className={plan.featured ? "is-featured" : undefined} data-shipsite-plan={plan.id}>
                <h3>{plan.name}</h3>
                <p className="vt-price"><strong>{plan.price}</strong> <span>{plan.period}</span></p>
                <ul>
                  {plan.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
                {plan.checkout ? (
                  <span className="vt-soon">Coming soon</span>
                ) : (
                  <a href={plan.href}>{plan.cta}</a>
                )}
              </li>
            ))}
          </ul>
        </Section>
        {compare ? (
          <Section id={compare.id} title={compare.title} aside={<figure className="vt-aside-figure"><figcaption>Free, Plus, Studio</figcaption><p>The table beside this is the difference you pay for.</p></figure>}>
            <p className="vt-prose">{renderCopy(compare.body)}</p>
            {compare.table ? (
              <div className="vt-table-wrap">
                <table>
                  {compare.table.caption ? <caption>{compare.table.caption}</caption> : null}
                  <thead>
                    <tr>{compare.table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
                  </thead>
                  <tbody>
                    {compare.table.rows.map((row) => (
                      <tr key={row.cells.join("|")}>{row.cells.map((cell) => <td key={cell}>{renderCopy(cell)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Section>
        ) : null}
        <CopySections sections={rest} />
        <CopyFaq faq={content.faq ?? []} title="Questions" />
      </main>
      <SiteFooter />
    </>
  );
}
