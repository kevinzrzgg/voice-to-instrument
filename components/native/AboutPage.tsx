import type { NativeRouteProps } from "./registry";
import { PageFrame } from "@/components/site/SiteChrome";
import { Body, PageHero, SectionParts, type Loose } from "@/components/site/Blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import { prose } from "@/lib/prose";

// About: the story runs down a reading column, and each section that has a
// picture gets it beside the text, as the proof of what the paragraph says.
export default function AboutPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as unknown as Loose[];
  const faq = content.faq ?? [];
  return (
    <PageFrame config={config} path="/about/">
      <div className="vt-container vt-in-page">
        <PageHero title={content.h1} text={content.heroText} />
        <div className="vt-figure">
          <img src="/images/about-recording-laptop.png" alt={t.aboutPictureAlt} width={1240} height={700} loading="eager" />
        </div>
        {sections.map((s) => (
          <section className="vt-in-sec vt-in-split" key={s.id} id={s.id}>
            <div className="vt-in-copy">
              <h2>{s.title}</h2>
              <Body s={s} />
            </div>
            <SectionParts s={s} />
          </section>
        ))}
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
        <section className="vt-in-closing">
          <h2>{t.closingTitle}</h2>
          <a className="vt-btn vt-convert" href="/#tool">{t.closingAction}</a>
        </section>
      </div>
    </PageFrame>
  );
}
