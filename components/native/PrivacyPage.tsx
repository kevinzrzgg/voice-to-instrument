import type { NativeRouteProps } from "./registry";
import { LegalPage } from "@/components/site/LegalPage";

export default function PrivacyPage(props: NativeRouteProps) {
  return <LegalPage {...props} path="/privacy/" updated="2026-12-10" />;
}
