"use client";

import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type PlausibleTag = { src?: string; domain?: string };
type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: PlausibleTag;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: IArguments[] };
  }
}

function appendScript(src: string, attributes?: Record<string, string>) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  if (attributes) {
    for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

/**
 * Owner analytics from lib/site-config.json analyticsTags. Production builds
 * only (NEXT_PUBLIC_BUILD_ENV=production); a preview renders nothing and loads
 * nothing. Ids are read from the config at runtime so a later id change needs
 * no code change. Every URL in this file is a vendor bootstrap named by the
 * measurement contract.
 */
export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags) return;

    if (typeof tags.ga4 === "string" && tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    if (typeof tags.clarity === "string" && tags.clarity) {
      window.clarity = window.clarity || function clarity() {
        (window.clarity!.q = window.clarity!.q || []).push(arguments);
      };
      appendScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    if (typeof tags.gtm === "string" && tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible && typeof tags.plausible.src === "string" && tags.plausible.src) {
      const attributes: Record<string, string> = {};
      if (typeof tags.plausible.domain === "string" && tags.plausible.domain) {
        attributes["data-domain"] = tags.plausible.domain;
      }
      appendScript(tags.plausible.src, attributes);
    }
  }, []);

  return null;
}
