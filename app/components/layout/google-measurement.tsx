"use client";

import { GoogleTagManager, sendGTMEvent } from "@next/third-parties/google";
import { useEffect, useLayoutEffect } from "react";

const consentDefaults = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
} as const;

// This module only loads after opt-in. Retain the previous measured URL for this document.
let consentInitialized = false;
let lastPageLocation = "";

export default function GoogleMeasurement({ gtmId, pageLocation }: { gtmId: string; pageLocation: string }) {
  useLayoutEffect(() => {
    // Layout effects run before the official loader's afterInteractive scripts.
    if (consentInitialized) return;
    const gtag: (command: "consent", action: "default" | "update", settings: Record<string, string>) => void =
      function () {
        // eslint-disable-next-line prefer-rest-params -- Google's gtag protocol expects an Arguments object.
        sendGTMEvent(arguments);
      };
    gtag("consent", "default", consentDefaults);
    gtag("consent", "update", { ...consentDefaults, analytics_storage: "granted" });
    consentInitialized = true;
  }, []);

  useEffect(() => {
    if (lastPageLocation === pageLocation) return;
    sendGTMEvent({
      event: "iusedaily_page_view",
      page_location: pageLocation,
      page_referrer: lastPageLocation,
    });
    lastPageLocation = pageLocation;
  }, [pageLocation]);

  return <GoogleTagManager gtmId={gtmId} />;
}
