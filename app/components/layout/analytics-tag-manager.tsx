"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { hasAnalyticsConsent, useConsentChoice } from "./analytics-consent";
import { CookieConsent } from "./cookie-consent";
import { useGoogleConsentMode } from "./google-privacy-messaging";

declare global {
  interface Window {
    dataLayer?: unknown[];
    iusedailyInitializeGoogleTag?: (gtmId: string, pageLocation: string) => void;
  }
}

const GoogleMeasurement = dynamic(() => import("./google-measurement"), { ssr: false });

export function AnalyticsTagManager({ gtmId, enabled, publicPaths, origin }: {
  gtmId: string;
  enabled: boolean;
  publicPaths: readonly string[];
  origin: string;
}) {
  const choice = useConsentChoice();
  const googleMode = useGoogleConsentMode();
  const pathname = usePathname();
  const allowed = googleMode === "granted" || (googleMode === "local" && hasAnalyticsConsent(choice));

  useEffect(() => {
    // A definitive withdrawal stops a running container in this document.
    if (!allowed && googleMode !== "checking" && googleMode !== "waiting" &&
        document.getElementById("iusedaily-google-tag")) window.location.reload();
  }, [allowed, googleMode]);

  if (!pathname || !publicPaths.includes(pathname)) return null;

  // If an injected CSP blocks the defaults, keep measurement off.
  const canLoad = enabled && allowed && typeof window !== "undefined" && typeof window.iusedailyInitializeGoogleTag === "function";

  return (
    <>
      <CookieConsent enabled={enabled} googleMode={googleMode} />
      {canLoad && <GoogleMeasurement gtmId={gtmId} pageLocation={new URL(pathname, origin).href} />}
    </>
  );
}
