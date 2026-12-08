"use client";

import { GoogleTagManager, sendGTMEvent } from "@next/third-parties/google";
import { useEffect, useLayoutEffect } from "react";

// This module only loads after opt-in. Retain the previous measured URL for this document.
let consentInitialized = false;
let lastPageLocation = "";

export default function GoogleMeasurement({ gtmId, pageLocation }: { gtmId: string; pageLocation: string }) {
  useLayoutEffect(() => {
    // Layout effects run before the official loader's afterInteractive scripts.
    if (consentInitialized) return;
    window.iusedailyUpdateAnalyticsConsent?.();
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
