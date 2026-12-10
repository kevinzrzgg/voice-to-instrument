"use client";

// The owner's analytics tags, rendered from lib/site-config.json (key
// analyticsTags — Shipsite keeps that current from the owner's settings, so a
// later id change needs no code). Production build only: never on a preview.
// Every script is appended with createElement, the vendors' bootstrap written
// as ordinary code, and no address appears here that the config does not name.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src: string; domain?: string };
};

export function Analytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig.analyticsTags ?? {}) as AnalyticsTags;
    const add = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
      document.head.appendChild(script);
    };
    const w = window as typeof window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; clarity?: { q?: unknown[]; ( ...args: unknown[]): void } };
    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) { (w.dataLayer as unknown[]).push(args); };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      add(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }
    if (tags.clarity) {
      w.clarity =
        w.clarity ||
        (function clarity(...args: unknown[]) {
          const q = (w.clarity as { q?: unknown[] }).q || [];
          q.push(args);
          (w.clarity as { q?: unknown[] }).q = q;
        } as unknown as { q?: unknown[]; (...args: unknown[]): void });
      add(`https://www.clarity.ms/tag/${tags.clarity}`);
    }
    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      (w.dataLayer as unknown[]).push({ "gtm.start": Date.now(), event: "gtm.js" });
      add(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }
    if (tags.cloudflare) {
      add("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }) });
    }
    if (tags.plausible?.src) {
      add(tags.plausible.src, { "data-domain": tags.plausible.domain ?? "" });
    }
  }, []);
  return null;
}
