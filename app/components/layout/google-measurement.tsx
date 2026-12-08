"use client";

import { useEffect } from "react";

// This module only loads after opt-in. Retain the previous measured URL for this document.
let lastPageLocation = "";

export default function GoogleMeasurement({ gtmId, measurementId, pageLocation }: {
  gtmId: string;
  measurementId: string;
  pageLocation: string;
}) {
  useEffect(() => {
    if (lastPageLocation === pageLocation || !window.gtag ||
        !window.iusedailyInitializeGoogleTag?.(gtmId, measurementId, pageLocation)) return;
    window.gtag("event", "page_view", {
      send_to: measurementId,
      page_location: pageLocation,
      page_referrer: lastPageLocation,
    });
    lastPageLocation = pageLocation;
  }, [gtmId, measurementId, pageLocation]);

  return null;
}
