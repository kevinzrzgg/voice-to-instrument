import type { NativeRouteProps } from "./registry";
import { PageFrame } from "@/components/site/SiteChrome";
import { Body, CtaLink, PageHero, type Loose } from "@/components/site/Blocks";
import { prose } from "@/lib/prose";
import { uiStringsFor } from "@/lib/ui-strings";

// How it works: a guide in the pricing page's family. The three steps stand
// side by side as one numbered row (the same rate-card grid the plans use);
// the example, the questions and the try-it section follow as plain sections.
// The copy names the hum-to-piano and voice-to-midi pages, which the plan
// holds until after launch; their words stay, their links lead to the tool.
const NOT_LIVE = ["/hum-to-piano/", "/voice-to-midi/"];
function liveHref(href: string): string {
  return NOT_LIVE.includes(href) ? "/" : href;
}
function liveText(text: string): string {
  let out = text;
  for (const h of NOT_LIVE) out = out.split(`](${h})`).join("](/#tool)");
  return out;
}

export default function HowItWorksPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as unknown as Loose[];
  const STEP_IDS = ["pitch-detection", "note-quantization", "instrument-rendering"];
  const steps = STEP_IDS.map((id) => sections.find((s) => s.id === id)).filter(Boolean) as Loose[];
  const rest = sections.filter((s) => !STEP_IDS.includes(String(s.id)));
  const ctas = (content.ctas ?? []) as Array<{ label: string; href: string; primary?: boolean }>;
  const faq = (content.faq ?? []) as Array<{ question: string; answer: string }>;

  return (
    <PageFrame config={config} path="/how-it-works/">
      <div className="vt-container vt-in-page">
        <PageHero title={content.h1} text={liveText(content.heroText ?? "")}>
          {ctas.map((c) =>
            c.primary ? (
              <a className="vt-btn vt-convert" href={liveHref(c.href)} key={c.label}>{c.label}</a>
            ) : (
              <CtaLink href={liveHref(c.href)} key={c.label}>{c.label}</CtaLink>
            ),
          )}
        </PageHero>

        <div className="vt-in-rates vt-in-steps" id="steps">
          {steps.map((s, i) => (
            <section className="vt-in-tier" key={String(s.id)} id={String(s.id)} aria-labelledby={`vt-step-${s.id}`}>
              <h2 id={`vt-step-${s.id}`}>
                <span className="vt-in-num" aria-hidden="true">{i + 1}</span>
                {s.title}
              </h2>
              <Body s={{ ...s, body: liveText(String(s.body ?? "")) }} />
            </section>
          ))}
        </div>

        {rest.map((s) => (
          <section className="vt-in-sec" key={String(s.id)} id={String(s.id)}>
            <h2>{s.title}</h2>
            <Body s={{ ...s, body: liveText(String(s.body ?? "")) }} />
          </section>
        ))}

        {faq.length ? (
          <section className="vt-in-sec vt-faq" id="questions">
            <h2>{t.faqTitle}</h2>
            {faq.map((f) => (
              <div key={f.question}>
                <h3>{f.question}</h3>
                <p>{prose(liveText(f.answer))}</p>
              </div>
            ))}
          </section>
        ) : null}

        <section className="vt-in-closing" id="try-it">
          <h2>{t.closingTitle}</h2>
          <p>{prose("Paid plans are coming later; see [what each plan includes](/pricing/).")}</p>
          <a className="vt-btn vt-convert" href="/#tool">{t.closingAction}</a>
        </section>
      </div>
    </PageFrame>
  );
}
