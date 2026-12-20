"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { syncToolAnalytics, trackToolDownload, type AnalyticsTool } from "@/src/lib/analytics";
import { hasAnalyticsConsent, readConsent, useConsentChoice } from "./analytics-consent";
import { CookieConsent } from "./cookie-consent";
import { useGoogleConsentMode, type GoogleConsentMode } from "./google-privacy-messaging";

declare global {
  interface Window {
    dataLayer?: unknown[];
    google_tag_manager?: Record<string, unknown>;
    iusedailyApplyAnalyticsConsent?: (granted: boolean) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

const scriptId = "iusedaily-gtm";

function startContainer(gtmId: string, dataLayer: unknown[], pageLocation: string) {
  if (document.getElementById(scriptId)) return true;

  // Do not feed events to a second installation that the app cannot control.
  if (window.google_tag_manager?.[gtmId] || Array.from(document.scripts).some(({ src }) => {
    if (!src) return false;
    const url = new URL(src);
    return ["/gtm.js", "/gtag/js"].includes(url.pathname) && url.searchParams.get("id") === gtmId;
  })) return false;

  dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  // Fire the Google tag on this event so its initial URL context is already available.
  dataLayer.push({ event: "iusedaily_analytics_ready", page_location: pageLocation, page_referrer: "" });
  const script = document.createElement("script");
  script.id = scriptId;
  script.async = true;
  script.referrerPolicy = "origin";
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
  document.head.append(script);
  return true;
}

function canonicalPath(pathname: string | null) {
  return pathname?.replace(/\/$/, "") || "/";
}

function analyticsAllowed(mode: GoogleConsentMode, choice: ReturnType<typeof readConsent>) {
  return mode === "granted" || (mode === "local" && hasAnalyticsConsent(choice));
}

export function AnalyticsTagManager({ gtmId, measurementId, enabled, publicPaths, toolsByPath, origin }: {
  gtmId: string;
  measurementId: string;
  enabled: boolean;
  publicPaths: readonly string[];
  toolsByPath: Record<string, AnalyticsTool>;
  origin: string;
}) {
  const choice = useConsentChoice();
  const googleMode = useGoogleConsentMode();
  const pathname = usePathname();
  const lastPageLocation = useRef("");

  useEffect(() => {
    const optOutKey = `ga-disable-${measurementId}` as const;

    function syncPageView(pathname: string | null, mode: GoogleConsentMode, consent: ReturnType<typeof readConsent>) {
      const allowed = analyticsAllowed(mode, consent);
      const path = canonicalPath(pathname);
      const isPublic = pathname !== null && publicPaths.includes(path);
      const canMeasure = enabled && allowed && isPublic && window.location.origin === origin;
      window[optOutKey] = !canMeasure;

      // Pause activity while the CMP is open or resolving, without interrupting its dialog.
      if (mode === "checking" || mode === "waiting") return;

      const { dataLayer, iusedailyApplyAnalyticsConsent } = window;
      if (!dataLayer || !iusedailyApplyAnalyticsConsent) return;
      iusedailyApplyAnalyticsConsent(allowed);
      if (!allowed && document.getElementById(scriptId)) {
        // Tear down the already-running Google runtime after a definitive withdrawal.
        window.location.reload();
        return;
      }

      if (!isPublic) lastPageLocation.current = "";
      if (!canMeasure) return;
      const pageLocation = new URL(path, origin).href;
      if (pageLocation === lastPageLocation.current || !startContainer(gtmId, dataLayer, pageLocation)) return;
      dataLayer.push({
        event: "iusedaily_page_view",
        page_location: pageLocation,
        page_referrer: lastPageLocation.current,
      });
      lastPageLocation.current = pageLocation;
    }

    function sync(pathname: string | null, mode: GoogleConsentMode, consent: ReturnType<typeof readConsent>) {
      syncPageView(pathname, mode, consent);
      const path = canonicalPath(pathname);
      if (pathname === null || !publicPaths.includes(path)) {
        syncToolAnalytics();
        return;
      }
      syncToolAnalytics({
        path,
        location: new URL(path, origin).href,
        tool: Object.hasOwn(toolsByPath, path) ? toolsByPath[path] : undefined,
        canSend: () => enabled
          && window.location.origin === origin && window[optOutKey] === false
          && Boolean(document.getElementById(scriptId))
          && analyticsAllowed(window.iusedailyGoogleConsentMode ?? "unavailable", readConsent()),
      });
    }

    function pauseCachedDocument(event: PageTransitionEvent) {
      if (event.persisted) window[optOutKey] = true;
    }

    function restoreCachedDocument(event: PageTransitionEvent) {
      if (!event.persisted) return;
      lastPageLocation.current = "";
      sync(location.pathname, window.iusedailyGoogleConsentMode ?? "unavailable", readConsent());
    }

    sync(pathname, googleMode, choice);
    window.addEventListener("pagehide", pauseCachedDocument);
    window.addEventListener("pageshow", restoreCachedDocument);
    document.addEventListener("click", trackToolDownload);
    return () => {
      window.removeEventListener("pagehide", pauseCachedDocument);
      window.removeEventListener("pageshow", restoreCachedDocument);
      document.removeEventListener("click", trackToolDownload);
    };
  }, [choice, enabled, googleMode, gtmId, measurementId, origin, pathname, publicPaths, toolsByPath]);

  return pathname && publicPaths.includes(canonicalPath(pathname))
    ? <CookieConsent enabled={enabled} googleMode={googleMode} />
    : null;
}
