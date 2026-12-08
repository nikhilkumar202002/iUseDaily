"use client";

import { useState, useSyncExternalStore } from "react";

const preferenceKey = "iusedaily.analytics-consent";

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

export function useAnalyticsConsent() {
  return useSyncExternalStore(subscribe, allowsAnalytics, () => false);
}

export function AnalyticsPreferences({ enabled }: { enabled: boolean }) {
  const allowed = useAnalyticsConsent();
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
      <p>{enabled ? `Optional measurement is ${allowed ? "on" : "off"} for this browser.` : "Optional measurement is currently paused."}</p>
      {(enabled || allowed) && <button
        type="button"
        onClick={changePreference}
        className="min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {allowed ? "Turn off optional measurement" : "Allow optional measurement"}
      </button>}
      {error && <p role="status">Your browser prevented this preference from being saved.</p>}
    </>
  );
}
