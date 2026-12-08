"use client";

import { useSyncExternalStore } from "react";

export type GoogleConsentMode = "checking" | "local" | "waiting" | "granted" | "denied" | "unavailable";

declare global {
  interface Window {
    iusedailyGoogleConsentMode?: GoogleConsentMode;
    iusedailyOpenGooglePreferences?: () => boolean;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("iusedaily:google-consent", listener);
  return () => window.removeEventListener("iusedaily:google-consent", listener);
}

export function useGoogleConsentMode() {
  return useSyncExternalStore(
    subscribe,
    () => window.iusedailyGoogleConsentMode ?? "unavailable",
    (): GoogleConsentMode => "checking",
  );
}
