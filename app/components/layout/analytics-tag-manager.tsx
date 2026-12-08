"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useAnalyticsConsent } from "./analytics-consent";

declare global {
  interface Window {
    iusedailyUpdateAnalyticsConsent?: () => void;
  }
}

const GoogleMeasurement = dynamic(() => import("./google-measurement"), { ssr: false });

export function AnalyticsTagManager({ gtmId, enabled, publicPaths, origin }: {
  gtmId: string;
  enabled: boolean;
  publicPaths: readonly string[];
  origin: string;
}) {
  const allowed = useAnalyticsConsent();
  const pathname = usePathname();

  useEffect(() => {
    // A fresh document stops scripts that were loaded before consent was withdrawn in another tab.
    if (!allowed && document.getElementById("_next-gtm")) window.location.reload();
  }, [allowed]);

  if (!enabled || !allowed || !pathname || !publicPaths.includes(pathname)) return null;
  // If an injected CSP blocks the defaults, keep measurement off.
  if (typeof window.iusedailyUpdateAnalyticsConsent !== "function") return null;
  return <GoogleMeasurement gtmId={gtmId} pageLocation={new URL(pathname, origin).href} />;
}
