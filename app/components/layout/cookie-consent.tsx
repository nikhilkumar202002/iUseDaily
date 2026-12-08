"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { X } from "lucide-react";
import {
  ConsentActions, ConsentCategories, GooglePreferences, consentButton, preferencesRequested, useConsentChoice, useSaveConsent,
} from "./analytics-consent";
import type { GoogleConsentMode } from "./google-privacy-messaging";
import { PublicLink } from "./public-link";

const policyLink = "rounded-sm text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-blue-300";

export function CookiePreferencesLink({ className }: { className: string }) {
  function openPreferences(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!window.dispatchEvent(new Event(preferencesRequested, { cancelable: true }))) event.preventDefault();
  }

  return <PublicLink href="/cookies#cookie-preferences" className={className} onClick={openPreferences}>Cookie Preferences</PublicLink>;
}

export function CookieConsent({ enabled, googleMode }: { enabled: boolean; googleMode: GoogleConsentMode }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const choice = useConsentChoice();
  const { saveChoice, status } = useSaveConsent(() => setOpen(false));
  const googleShowing = googleMode === "waiting";

  useEffect(() => {
    function openPreferences(event: Event) {
      event.preventDefault();
      if (!googleShowing) setOpen(true);
    }
    window.addEventListener(preferencesRequested, openPreferences);
    return () => window.removeEventListener(preferencesRequested, openPreferences);
  }, [googleShowing]);

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (open && !googleShowing && !modal.open) modal.showModal();
    else if (modal.open && (!open || googleShowing)) modal.close();
  }, [open, googleShowing]);

  return (
    <>
      {choice === null && googleMode === "local" && (
        <section aria-labelledby="cookie-consent-title" className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-3xl rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xl sm:inset-x-5 sm:bottom-5 sm:p-5">
          <h2 id="cookie-consent-title" className="text-base font-semibold">Your cookie choices</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Essential cookies keep iUseDaily working. You can choose whether to allow optional measurement and save an advertising preference.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <PublicLink href="/privacy" className={policyLink}>Privacy Policy</PublicLink>
            <PublicLink href="/cookies" className={policyLink}>Cookie Policy</PublicLink>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 min-[390px]:grid-cols-2 sm:flex sm:flex-wrap">
            <ConsentActions onSave={saveChoice} />
            <button type="button" className={consentButton} onClick={() => setOpen(true)}>Manage Preferences</button>
          </div>
          {status && <p role="status" className="mt-2 text-sm text-muted-foreground">{status}</p>}
        </section>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="cookie-dialog-title"
        onClose={(event) => { if (!event.currentTarget.open) setOpen(false); }}
        className="m-auto w-[calc(100%_-_1.5rem)] max-w-lg max-h-[calc(100dvh_-_1.5rem)] overflow-y-auto rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xl backdrop:bg-black/55 sm:p-6"
      >
        <header className="flex items-start justify-between gap-4">
          <h2 id="cookie-dialog-title" className="pt-2 text-lg font-semibold">Cookie Preferences</h2>
          <button
            type="button"
            aria-label="Close Cookie Preferences"
            className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            onClick={() => setOpen(false)}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="mt-3 space-y-4 text-sm text-muted-foreground">
          {!enabled && <p>Analytics is currently paused. You can still save your preferences.</p>}
          {googleMode === "checking" ? <p>Checking available consent settings…</p> : googleMode === "local" ? (
            <ConsentCategories choice={choice} onSave={saveChoice} />
          ) : <GooglePreferences mode={googleMode} />}
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <PublicLink href="/privacy" className={policyLink}>Privacy Policy</PublicLink>
            <PublicLink href="/cookies" className={policyLink}>Cookie Policy</PublicLink>
          </div>
          {status && <p role="status">{status}</p>}
        </div>
      </dialog>
    </>
  );
}
