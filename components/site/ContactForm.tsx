"use client";

import { useState, type FormEvent } from "react";

type Props = {
  labels: { name: string; email: string; message: string; send: string; sending: string; sent: string; failed: string; hint: string };
};

export function ContactForm({ labels }: Props) {
  const [status, setStatus] = useState<"" | "sending" | "sent" | "failed">("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus("sending");
    try {
      const res = await fetch("/api/_site/contact", { method: "POST", body: data });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="vt-in-form" data-shipsite-contact onSubmit={submit}>
      <div className="vt-field">
        <label htmlFor="vt-name">{labels.name}</label>
        <input id="vt-name" name="name" type="text" autoComplete="name" />
      </div>
      <div className="vt-field">
        <label htmlFor="vt-email">{labels.email}</label>
        <input id="vt-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="vt-field">
        <label htmlFor="vt-message">{labels.message}</label>
        <textarea id="vt-message" name="message" rows={7} required aria-describedby="vt-msg-hint" />
        <p id="vt-msg-hint" className="vt-hint">{labels.hint}</p>
      </div>
      <button className="vt-btn vt-convert vt-in-send" type="submit" aria-busy={busy}>
        {status === "sending" ? labels.sending : labels.send}
      </button>
      <p className="vt-in-status" data-shipsite-status role="status" aria-live="polite">
        {status === "sending" ? labels.sending : status === "sent" ? labels.sent : status === "failed" ? labels.failed : ""}
      </p>
    </form>
  );
}
