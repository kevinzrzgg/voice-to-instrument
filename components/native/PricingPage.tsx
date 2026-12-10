import type { NativeRouteProps } from "./registry";
import { PageFrame } from "@/components/site/SiteChrome";
import { Body, CtaLink, PageHero, SectionParts, type Loose } from "@/components/site/Blocks";
import { prose } from "@/lib/prose";
import { uiStringsFor } from "@/lib/ui-strings";

// Pricing: five plans stand side by side as a rate card, the way a studio reads a
// rate sheet: the two tiers as columns, their billing periods as rows under each.
const PERIODS: Record<string, { tier: "plus" | "studio"; price: string; per: string; entry?: boolean }> = {
  "Plus": { tier: "plus", price: "$1", per: "first month", entry: true },
  "Plus yearly": { tier: "plus", price: "$5", per: "a month" },
  "Plus Lifetime": { tier: "plus", price: "$49", per: "once" },
  "Studio": { tier: "studio", price: "$14", per: "a month" },
  "Studio yearly": { tier: "studio", price: "$11.67", per: "a month" },
};

export default function PricingPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as unknown as Loose[];
  const plans = sections.find((s) => s.id === "plans");
  const rest = sections.filter((s) => s !== plans);
  const faq = content.faq ?? [];
  const selling = config.publicSalesAllowed === true;
  const intro = plans?.items?.find((i) => i.title === "Plus")?.body ?? "";
  const groups = [
    { tier: "plus", name: "Plus" },
    { tier: "studio", name: "Studio" },
  ];

  return (
    <PageFrame config={config} path="/pricing/">
      <div className="vt-container vt-in-page">
        <PageHero title={content.h1} text={content.heroText} />
        {!selling ? <p className="vt-in-soon">{t.comingSoon}</p> : null}

        <div className="vt-in-rates" id="plans">
          {groups.map((g) => {
            const rows = (plans?.items ?? []).filter((i) => PERIODS[i.title]?.tier === g.tier);
            const first = rows[0];
            return (
              <section className="vt-in-tier" key={g.tier} aria-labelledby={`vt-tier-${g.tier}`}>
                <h2 id={`vt-tier-${g.tier}`}>{g.name}</h2>
                {first ? (
                  <ul className="vt-in-rows">
                    {rows.map((r) => {
                      const p = PERIODS[r.title];
                      return (
                        <li key={r.title} className={p.entry ? "is-entry" : undefined}>
                          <div className="vt-in-price">
                            <span className="vt-in-amount">{p.price}</span>
                            <span className="vt-in-per">{p.per}</span>
                            <span className="vt-in-way">{r.title.replace(g.name, "").trim() || t.billedMonthly}</span>
                          </div>
                          <p>{prose(r.body)}</p>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </section>
            );
          })}
          <section className="vt-in-tier vt-in-free" aria-labelledby="vt-tier-free">
            <h2 id="vt-tier-free">{t.freePlan}</h2>
            <p className="vt-in-price">
              <span className="vt-in-amount">$0</span>
            </p>
            <p>{t.freeNote}</p>
            <CtaLink href="/#tool">{t.headerCta}</CtaLink>
          </section>
        </div>
        <p className="vt-in-terms">{intro}</p>

        <p className="vt-in-terms">
          {prose(
            "Cancel any time from your account and keep what you paid for until the period ends. A full refund within 14 days of a charge if you have not used its paid allowance, as set out on the [refund policy page](/refund/).",
          )}
        </p>

{rest.map((s) =>
          s.id === "faq" ? (
            <section className="vt-in-sec" key={s.id} id={s.id}>
              <h2>{s.title}</h2>
              {s.body ? <Body s={s} /> : null}
            </section>
          ) : (
            <section className="vt-in-sec" key={s.id} id={s.id}>
              <h2>{s.title}</h2>
              <Body s={s} />
              <SectionParts s={s} />
            </section>
          ),
        )}

        {faq.length ? (
          <section className="vt-in-sec vt-faq" id="questions">
            <h2>{t.faqTitle}</h2>
            {faq.map((f) => (
              <details key={f.question}>
                <summary>{f.question}</summary>
                <p>{prose(f.answer)}</p>
              </details>
            ))}
          </section>
        ) : null}

        <section className="vt-in-closing" id="back">
          <h2>{t.closingTitle}</h2>
          <p>
            New to the converter? See{" "}
            <a href="/how-it-works/">how the voice-to-instrument converter works</a>, step
            by step.
          </p>
          <a className="vt-btn vt-convert" href="/#tool">{t.closingAction}</a>
        </section>
      </div>
    </PageFrame>
  );
}
