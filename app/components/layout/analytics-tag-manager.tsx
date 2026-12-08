"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { hasAnalyticsConsent, useConsentChoice } from "./analytics-consent";
import { CookieConsent } from "./cookie-consent";
import { useGoogleConsentMode } from "./google-privacy-messaging";

declare global {
  interface Window {
    gtag?: (command: "event", name: string, parameters: Record<string, string>) => void;
    iusedailyApplyAnalyticsConsent?: (granted: boolean) => void;
    iusedailyInitializeGoogleTag?: (gtmId: string, measurementId: string, pageLocation: string) => boolean;
  }
}

const GoogleMeasurement = dynamic(() => import("./google-measurement"), { ssr: false });

export function AnalyticsTagManager({ gtmId, measurementId, enabled, publicPaths, origin }: {
  gtmId: string;
  measurementId: string;
  enabled: boolean;
  publicPaths: readonly string[];
  origin: string;
}) {
  const choice = useConsentChoice();
  const googleMode = useGoogleConsentMode();
  const pathname = usePathname();
  const allowed = googleMode === "granted" || (googleMode === "local" && hasAnalyticsConsent(choice));

  useEffect(() => {
    if (googleMode === "checking" || googleMode === "waiting") return;

    // A definitive withdrawal stops a running container in this document.
    if (!allowed && document.getElementById("iusedaily-google-tag")) {
      window.location.reload();
      return;
    }

    // Record consent even if loading the Google tag is paused for this build.
    window.iusedailyApplyAnalyticsConsent?.(allowed);
  }, [allowed, googleMode]);

  if (!pathname || !publicPaths.includes(pathname)) return null;

  // If an injected CSP blocks the defaults, keep measurement off.
  const canLoad = enabled && allowed && typeof window !== "undefined" && typeof window.iusedailyInitializeGoogleTag === "function";

  return (
    <>
      <CookieConsent enabled={enabled} googleMode={googleMode} />
      {canLoad && <GoogleMeasurement gtmId={gtmId} measurementId={measurementId} pageLocation={new URL(pathname, origin).href} />}
    </>
  );
}
