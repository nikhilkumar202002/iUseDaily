"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Script from "next/script";

const preferenceKey = "iusedaily.analytics-consent";
const containerId = "GTM-WDMGSKW9";

function allowsAnalytics() {
  try {
    return window.localStorage.getItem(preferenceKey) === "granted";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

export function AnalyticsTagManager() {
  const allowed = useSyncExternalStore(subscribe, allowsAnalytics, () => false);

  useEffect(() => {
    // Reload tabs with an active container when consent is withdrawn elsewhere.
    if (!allowed && document.getElementById("iusedaily-gtm")) window.location.reload();
  }, [allowed]);

  if (!allowed) return null;

  return (
    <Script id="iusedaily-gtm-bootstrap" strategy="afterInteractive">
      {`
        window.dataLayer = window.dataLayer || [];
        function gtag() { window.dataLayer.push(arguments); }
        if (!document.getElementById("iusedaily-gtm")) {
          const consent = {
            ad_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied",
            analytics_storage: "denied"
          };
          gtag("consent", "default", consent);
          gtag("consent", "update", { ...consent, analytics_storage: "granted" });
          window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
          const script = document.createElement("script");
          script.id = "iusedaily-gtm";
          script.async = true;
          script.src = "https://www.googletagmanager.com/gtm.js?id=${containerId}";
          document.head.appendChild(script);
        }
      `}
    </Script>
  );
}

export function AnalyticsPreferences() {
  const allowed = useSyncExternalStore(subscribe, allowsAnalytics, () => false);
  const [error, setError] = useState(false);

  function changePreference() {
    try {
      if (allowed) window.localStorage.removeItem(preferenceKey);
      else window.localStorage.setItem(preferenceKey, "granted");
    } catch {
      setError(true);
      return;
    }

    // A fresh document stops scripts that were loaded under the previous choice.
    window.location.reload();
  }

  return (
    <>
      <p>Optional measurement is {allowed ? "on" : "off"} for this browser.</p>
      <button
        type="button"
        onClick={changePreference}
        className="min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {allowed ? "Turn off optional measurement" : "Allow optional measurement"}
      </button>
      {error && <p role="status">Your browser prevented this preference from being saved.</p>}
    </>
  );
}
