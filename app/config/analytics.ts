// The static export reads these settings at build time.
export const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "GTM-WDMGSKW9";
// The browser uses this ID only for Google's measurement opt-out flag.
export const ga4MeasurementId = "G-3MM2JT8N1H";

if (!/^GTM-[A-Z0-9]+$/.test(gtmId)) {
  throw new Error("NEXT_PUBLIC_GTM_ID must be a Google Tag Manager container ID.");
}

export function isAnalyticsMeasurementReady(env: NodeJS.ProcessEnv) {
  return env.IUSEDAILY_GTM_MEASUREMENT_READY === undefined
    ? env.IUSEDAILY_STATIC_TARGET === "cloudflare"
    : env.IUSEDAILY_GTM_MEASUREMENT_READY === "true";
}

export const measurementReady = isAnalyticsMeasurementReady(process.env);
