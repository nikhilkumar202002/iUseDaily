"use client";

import { useState, useSyncExternalStore } from "react";

const preferenceKey = "iusedaily.analytics-consent";
const buttonStyle = "min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
type ConsentChoice = "granted" | "denied";

function readConsent(): ConsentChoice | null {
  try {
    const choice = window.localStorage.getItem(preferenceKey);
    return choice === "granted" || choice === "denied" ? choice : null;
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

function useConsentChoice() {
  return useSyncExternalStore(subscribe, readConsent, () => null);
}

export function useAnalyticsConsent() {
  return useConsentChoice() === "granted";
}

export function AnalyticsPreferences({ enabled }: { enabled: boolean }) {
  const choice = useConsentChoice();
  const [error, setError] = useState(false);

  function saveChoice(nextChoice: ConsentChoice) {
    try {
      window.localStorage.setItem(preferenceKey, nextChoice);
    } catch {
      setError(true);
      return;
    }

    // A fresh document stops scripts that were loaded before consent was withdrawn.
    window.location.reload();
  }

  return (
    <>
      <p>{enabled ? `Optional measurement is ${choice === "granted" ? "on" : "off"} for this browser.` : "Optional measurement is currently paused."}</p>
      <div className="flex flex-wrap gap-2">
        {enabled && choice !== "granted" && (
          <button type="button" onClick={() => saveChoice("granted")} className={buttonStyle}>
            Allow optional measurement
          </button>
        )}
        {choice !== "denied" && (
          <button type="button" onClick={() => saveChoice("denied")} className={buttonStyle}>
            {choice === "granted" ? "Turn off optional measurement" : "Reject optional measurement"}
          </button>
        )}
      </div>
      {error && <p role="status">Your browser prevented this preference from being saved.</p>}
    </>
  );
}
