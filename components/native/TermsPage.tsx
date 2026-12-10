import type { NativeRouteProps } from "./registry";
import { LegalPage } from "@/components/site/LegalPage";

export default function TermsPage(props: NativeRouteProps) {
  return <LegalPage {...props} path="/terms/" updated="2026-12-10" />;
}
