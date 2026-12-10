import type { SiteConfig } from "@/lib/site-config";

/**
 * Whether this build shows sign-in and checkout controls. While the site launches
 * free first (no sign-in provider, no live payment keys, sales paused) neither
 * belongs on a page; a later change turns them on by itself.
 */
export function configSells(config: SiteConfig): boolean {
  const billing = config.runtimeRequirements?.requiresBilling === true;
  return billing && config.publicSalesAllowed === true;
}

export function configHasAccounts(config: SiteConfig): boolean {
  const auth = config.runtimeRequirements?.requiresAuth === true;
  const billing = config.runtimeRequirements?.requiresBilling === true;
  return auth && billing && config.publicSalesAllowed === true;
}
