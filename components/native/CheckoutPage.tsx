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
        <Section
          id="checkout"
          title={content.h1}
          aside={
            <figure className="vt-aside-figure">
              <figcaption>Not open yet</figcaption>
              <p>The free converter needs no account. Plans stay on the pricing page until checkout opens.</p>
            </figure>
          }
        >
          <p className="vt-prose">{renderCopy(content.heroText)}</p>
          <p className="vt-soon">Paid checkout is not open yet. The free converter on the home page needs no account.</p>
          <p>
            <a className="vt-back" href="/">Convert my hum</a>
          </p>
        </Section>
        <CopySections sections={content.sections ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
