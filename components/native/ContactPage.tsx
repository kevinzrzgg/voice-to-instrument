"use client";

import { useState } from "react";
import { Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import { CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function ContactPage({ content, route }: NativeRouteProps) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus("Sending…");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? "Visitor"),
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          path: "/contact/",
        }),
      });
      setStatus(response.ok ? "Message stored. We will reply to that address." : "Could not store the message. Try again.");
      if (response.ok) form.reset();
    } catch {
      setStatus("Could not store the message. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <a className="skip" href="#write">Skip to the form</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <Section
          id="write"
          title={content.h1}
          aside={
            <figure className="vt-aside-figure">
              <figcaption>A reply needs an email</figcaption>
              <p>The message stays with this site. A wrong result includes the take, the instrument and the sensitivity.</p>
            </figure>
          }
        >
          <p className="vt-prose">{renderCopy(content.heroText)}</p>
          <form className="vt-form" data-shipsite-contact onSubmit={onSubmit}>
            <label>
              Email for the reply
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <label>
              Message
              <textarea name="message" required minLength={8} />
            </label>
            <button type="submit" aria-busy={busy}>{busy ? "Sending…" : "Send the message"}</button>
            <p data-shipsite-status role="status" aria-live="polite">{status}</p>
          </form>
        </Section>
        <CopySections sections={content.sections ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
