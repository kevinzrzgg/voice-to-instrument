import type { NativeRouteProps } from "./registry";
import { PageFrame } from "@/components/site/SiteChrome";
import { Body, PageHero, SectionParts, type Loose } from "@/components/site/Blocks";
import { ContactForm } from "@/components/site/ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";

// Contact: the form is the page's object and sits where the eye lands; what to
// send and what cannot be answered sit beside it, to be read while writing.
export default function ContactPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as unknown as Loose[];
  return (
    <PageFrame config={config} path="/contact/">
      <div className="vt-container vt-in-page">
        <PageHero title={content.h1} text={content.heroText} />
        <div className="vt-in-contact">
          <section className="vt-in-formcard" aria-labelledby="vt-form-title">
            <h2 id="vt-form-title">{t.formTitle}</h2>
            <ContactForm labels={{ name: t.formName, email: t.formEmail, message: t.formMessage, send: t.send, sending: t.sending, sent: t.sent, failed: t.sendFailed, hint: t.formHint }} />
          </section>
          <div className="vt-in-aside">
            {sections.slice(0, 2).map((s) => (
              <section key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                <Body s={s} />
                <SectionParts s={s} />
              </section>
            ))}
          </div>
        </div>
        {sections.slice(2).map((s) => (
          <section className="vt-in-sec" key={s.id} id={s.id}>
            <h2>{s.title}</h2>
            <Body s={s} />
            <SectionParts s={s} />
          </section>
        ))}
        <section className="vt-in-closing">
          <h2>{t.closingTitle}</h2>
          <a className="vt-btn vt-convert" href="/#tool">{t.closingAction}</a>
        </section>
      </div>
    </PageFrame>
  );
}
