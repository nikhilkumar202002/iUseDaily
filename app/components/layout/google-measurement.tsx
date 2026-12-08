"use client";

import { useEffect } from "react";

// This module only loads after opt-in. Retain the previous measured URL for this document.
let lastPageLocation = "";

export default function GoogleMeasurement({ gtmId, pageLocation }: { gtmId: string; pageLocation: string }) {
  useEffect(() => {
    window.iusedailyInitializeGoogleTag?.(gtmId, pageLocation);
    if (lastPageLocation === pageLocation || !window.dataLayer) return;
    window.dataLayer.push({
      event: "iusedaily_page_view",
      page_location: pageLocation,
      page_referrer: lastPageLocation,
    });
    lastPageLocation = pageLocation;
  }, [gtmId, pageLocation]);

  return null;
}
