"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { PublicLink } from "./public-link";
import { useGoogleConsentMode, type GoogleConsentMode } from "./google-privacy-messaging";

const preferenceKey = "iusedaily.analytics-consent";
const consentChanged = "iusedaily:consent-changed";
export const preferencesRequested = "iusedaily:cookie-preferences";
export const consentButton = "inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const policyLink = "rounded-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-blue-300";

type ConsentChoice = "analytics" | "advertising" | "all" | "denied";
type SaveChoice = (choice: ConsentChoice) => void;

export function readConsent(): ConsentChoice | null {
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

export function useConsentChoice() {
  return useSyncExternalStore(subscribe, readConsent, () => null);
}

export function hasAnalyticsConsent(choice: ConsentChoice | null) {
  return choice === "analytics" || choice === "all";
}

export function useSaveConsent(onSaved?: () => void) {
  const [status, setStatus] = useState("");

  function saveChoice(choice: ConsentChoice) {
    try {
      window.localStorage.setItem(preferenceKey, choice);
    } catch {
      setStatus("Your browser prevented these preferences from being saved.");
      return;
    }

    // Active documents reload through the shared analytics controller on withdrawal.
    window.dispatchEvent(new Event(consentChanged));
    setStatus("Cookie preferences saved.");
    onSaved?.();
  }

  return { saveChoice, status };
}

export function ConsentActions({ onSave }: { onSave: SaveChoice }) {
  return (
    <>
      <button type="button" className={consentButton} onClick={() => onSave("all")}>Accept All</button>
      <button type="button" className={consentButton} onClick={() => onSave("denied")}>Reject Optional Cookies</button>
    </>
  );
}

export function ConsentCategories({ choice, onSave }: { choice: ConsentChoice | null; onSave: SaveChoice }) {
  function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const analytics = data.has("analytics");
    const advertising = data.has("advertising");
    onSave(analytics ? (advertising ? "all" : "analytics") : (advertising ? "advertising" : "denied"));
  }

  return (
    <form key={choice ?? "unset"} onSubmit={savePreferences} className="space-y-4">
      <fieldset className="divide-y rounded-xl border border-border px-4">
        <legend className="sr-only">Cookie categories</legend>
        <label className="flex cursor-default items-start justify-between gap-4 py-3">
          <span>
            <span className="block text-sm font-semibold text-foreground">Essential cookies</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">Always active. Keep the site working and remember your preferences.</span>
          </span>
          <input type="checkbox" checked disabled className="mt-1 size-4 shrink-0 accent-primary" />
        </label>
        <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
          <span>
            <span className="block text-sm font-semibold text-foreground">Analytics cookies</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">Allow optional measurement of visits to public pages.</span>
          </span>
          <input type="checkbox" name="analytics" defaultChecked={hasAnalyticsConsent(choice)} className="mt-1 size-4 shrink-0 accent-primary" />
        </label>
        <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
          <span>
            <span className="block text-sm font-semibold text-foreground">Advertising cookies</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">Save a separate preference. Google Privacy &amp; Messaging manages consent for AdSense where it appears.</span>
          </span>
          <input type="checkbox" name="advertising" defaultChecked={choice === "advertising" || choice === "all"} className="mt-1 size-4 shrink-0 accent-primary" />
        </label>
      </fieldset>
      <button type="submit" className="min-h-11 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Save Preferences</button>
    </form>
  );
}

export function GooglePreferences({ mode }: { mode: GoogleConsentMode }) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <div className="space-y-3">
      <p>Google Privacy &amp; Messaging manages the available consent choices for this browser.</p>
      {mode !== "unavailable" && (
        <button type="button" className={consentButton} onClick={() => setUnavailable(!window.iusedailyOpenGooglePreferences?.())}>
          Open Google privacy settings
        </button>
      )}
      {(mode === "unavailable" || unavailable) && (
        <p>Open the <PublicLink href="/" className={policyLink}>homepage</PublicLink> to access Google’s message when available.</p>
      )}
    </div>
  );
}

export function AnalyticsPreferences({ enabled }: { enabled: boolean }) {
  const choice = useConsentChoice();
  const mode = useGoogleConsentMode();
  const { saveChoice, status } = useSaveConsent();

  return (
    <div className="space-y-4">
      {!enabled && <p>Analytics is currently paused. You can still save your preferences for this browser.</p>}
      {mode === "checking" ? <p>Checking available consent settings…</p> : mode === "local" ? (
        <>
          <div className="flex flex-wrap gap-2"><ConsentActions onSave={saveChoice} /></div>
          <details className="rounded-xl border bg-card p-4">
            <summary className="cursor-pointer rounded-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              Manage Preferences
            </summary>
            <div className="mt-4"><ConsentCategories choice={choice} onSave={saveChoice} /></div>
          </details>
        </>
      ) : <GooglePreferences mode={mode} />}
      {status && <p role="status">{status}</p>}
    </div>
  );
}
