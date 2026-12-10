import type { NativeRouteProps } from "./registry";
import { LegalPage } from "@/components/site/LegalPage";

export default function CookiesPage(props: NativeRouteProps) {
  return <LegalPage {...props} path="/cookies/" updated="2026-12-10" />;
}
