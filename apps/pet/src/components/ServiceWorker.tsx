"use client";
import { useEffect } from "react";

/**
 * Registers /sw.js (ADR 0010), which only shows the offline page when there's no connection; it
 * caches nothing personal. Production only, so development always hits the network.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
  }, []);
  return null;
}
