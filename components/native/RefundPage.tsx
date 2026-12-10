import type { NativeRouteProps } from "./registry";
import { LegalPage } from "@/components/site/LegalPage";

export default function RefundPage(props: NativeRouteProps) {
  return <LegalPage {...props} path="/refund/" updated="2026-12-10" />;
}
