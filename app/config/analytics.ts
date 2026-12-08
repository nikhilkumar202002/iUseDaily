// The static export reads these settings at build time.
export const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "GTM-WDMGSKW9";

if (!/^GTM-[A-Z0-9]+$/.test(gtmId)) {
  throw new Error("NEXT_PUBLIC_GTM_ID must be a Google Tag Manager container ID.");
}

// Enable after the published container and stream use only the allow-listed page-view event.
export const measurementReady = process.env.IUSEDAILY_GTM_MEASUREMENT_READY === "true";
