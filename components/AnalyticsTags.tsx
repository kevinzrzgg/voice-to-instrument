"use client";

import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

type AnalyticsTagsConfig = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

/** Loads the owner's analytics tags from site-config on the production build only. Renders nothing. */
export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTagsConfig }).analyticsTags;
    if (!tags) return;
    const win = window as AnalyticsWindow;

    const append = (src: string, attributes?: Record<string, string>) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      if (attributes) {
        for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    };

    if (typeof tags.ga4 === "string" && tags.ga4) {
      win.dataLayer = win.dataLayer || [];
      win.gtag = function () {
        win.dataLayer!.push(arguments);
      };
      win.gtag("js", new Date());
      win.gtag("config", tags.ga4);
      append(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    if (typeof tags.clarity === "string" && tags.clarity) {
      const clarityId = tags.clarity;
      win.clarity =
        win.clarity ||
        function () {
          const stub = win.clarity;
          if (!stub) return;
          (stub.q = stub.q || []).push(arguments);
        };
      append(`https://www.clarity.ms/tag/${clarityId}`);
    }

    if (typeof tags.gtm === "string" && tags.gtm) {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      append(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      append("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    const plausible = tags.plausible;
    if (plausible && typeof plausible.src === "string" && plausible.src && typeof plausible.domain === "string" && plausible.domain) {
      append(plausible.src, { "data-domain": plausible.domain });
    }
  }, []);

  return null;
}
