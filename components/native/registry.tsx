import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage";
import { AboutPage } from "./AboutPage";
import { CheckoutPage } from "./CheckoutPage";
import { ContactPage } from "./ContactPage";
import { LegalPage } from "./LegalPage";
import { HumToPianoPage } from "./HumToPianoPage";
import { PricingPage } from "./PricingPage";
import { VoiceToMidiPage } from "./VoiceToMidiPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/about/": AboutPage,
  "/checkout/": CheckoutPage,
  "/contact/": ContactPage,
  "/cookies/": LegalPage,
  "/hum-to-piano/": HumToPianoPage,
  "/pricing/": PricingPage,
  "/privacy/": LegalPage,
  "/refund/": LegalPage,
  "/terms/": LegalPage,
  "/voice-to-midi/": VoiceToMidiPage,
};

