"use client";

// The visit record: one page_view per page, through the site's one event
// helper. Renders nothing; fires once per path the visitor actually opens.
import { useEffect } from "react";
import { track } from "@/lib/shipsite-events";

export function PageEvents() {
  useEffect(() => {
    track("page_view");
  }, []);
  return null;
}
