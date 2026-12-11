import { Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import { CopySections } from "./CopyView";
import type { NativeRouteProps } from "./registry";

export function CheckoutPage({ content, route }: NativeRouteProps) {
  return (
    <>
      <a className="skip" href="#checkout">Skip to checkout</a>
      <SiteHeader currentPath={route.path} />
      <main id="main">
        <Section id="checkout" title={content.h1}>
          <p className="vt-prose">{renderCopy(content.heroText)}</p>
          <p>
            <a href="/api/pay/checkout?plan=plus" data-shipsite-checkout data-product="plus">Continue to Plus checkout</a>
          </p>
        </Section>
        <CopySections sections={content.sections ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
