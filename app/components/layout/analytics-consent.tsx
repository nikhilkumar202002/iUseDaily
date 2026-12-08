"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { PublicLink } from "./public-link";

const preferenceKey = "iusedaily.analytics-consent";
const consentChanged = "iusedaily:consent-changed";
const buttonStyle = "min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const primaryButton = "min-h-11 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
type ConsentChoice = "analytics" | "advertising" | "all" | "denied";

function readConsent(): ConsentChoice | null {
  try {
    const choice = window.localStorage.getItem(preferenceKey);
    if (choice === "granted") return "analytics"; // The previous grant covered analytics only.
    return choice === "analytics" || choice === "advertising" || choice === "all" || choice === "denied" ? choice : null;
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(consentChanged, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(consentChanged, listener);
  };
}

function useConsentChoice() {
  return useSyncExternalStore(subscribe, readConsent, () => null);
}

function hasAnalyticsConsent(choice: ConsentChoice | null) {
  return choice === "analytics" || choice === "all";
}

export function useAnalyticsConsent() {
  return hasAnalyticsConsent(useConsentChoice());
}

export function AnalyticsPreferences({ enabled }: { enabled: boolean }) {
  const choice = useConsentChoice();
  const [status, setStatus] = useState("");

  function saveChoice(nextChoice: ConsentChoice) {
    if (choice === nextChoice) {
      setStatus("Your preferences are already saved.");
      return;
    }
    try {
      window.localStorage.setItem(preferenceKey, nextChoice);
    } catch {
      setStatus("Your browser prevented these preferences from being saved.");
      return;
    }

    // Reload only when the analytics decision changes. This stops a running container on withdrawal.
    if (enabled && hasAnalyticsConsent(choice) !== hasAnalyticsConsent(nextChoice)) {
      window.location.reload();
    } else {
      window.dispatchEvent(new Event(consentChanged));
      setStatus("Cookie preferences saved.");
    }
  }

  function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const analytics = data.has("analytics");
    const advertising = data.has("advertising");
    if (analytics && advertising) saveChoice("all");
    else if (analytics) saveChoice("analytics");
    else if (advertising) saveChoice("advertising");
    else saveChoice("denied");
  }

  return (
    <div className="space-y-4">
      {!enabled && <p>Analytics is currently paused. You can still save your preferences for this browser.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primaryButton} onClick={() => saveChoice("all")}>Accept All</button>
        <button type="button" className={buttonStyle} onClick={() => saveChoice("denied")}>Reject All</button>
      </div>
      <details className="rounded-xl border bg-card p-4">
        <summary className="cursor-pointer rounded-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          Manage Preferences
        </summary>
        <form key={choice ?? "unset"} onSubmit={savePreferences} className="mt-4 space-y-4">
          <fieldset className="space-y-4">
            <legend className="sr-only">Cookie categories</legend>
            <div>
              <label className="flex items-center gap-2 font-medium text-foreground">
                <input type="checkbox" checked disabled className="size-4 accent-primary" />
                Necessary cookies
              </label>
              <p className="mt-1 text-sm">Always on. These support site functionality, including saving this choice.</p>
            </div>
            <div>
              <label className="flex items-center gap-2 font-medium text-foreground">
                <input type="checkbox" name="analytics" defaultChecked={hasAnalyticsConsent(choice)} className="size-4 accent-primary" />
                Analytics cookies
              </label>
              <p className="mt-1 text-sm">Allow optional measurement of visits to public pages.</p>
            </div>
            <div>
              <label className="flex items-center gap-2 font-medium text-foreground">
                <input type="checkbox" name="advertising" defaultChecked={choice === "advertising" || choice === "all"} className="size-4 accent-primary" />
                Advertising cookies
              </label>
              <p className="mt-1 text-sm">
                Save your advertising preference here. AdSense is under review. If Google shows a Privacy &amp; Messaging prompt on the <PublicLink href="/" className="text-primary underline underline-offset-4 dark:text-blue-300">homepage</PublicLink>, use it to manage Google’s advertising consent.
              </p>
            </div>
          </fieldset>
          <button type="submit" className={buttonStyle}>Save Preferences</button>
        </form>
      </details>
      {status && <p role="status">{status}</p>}
    </div>
  );
}
