import Script from "next/script";

export function AnalyticsBootstrap() {
  return (
    <Script id="iusedaily-analytics-consent" strategy="beforeInteractive">
      {`
        (() => {
          if (window.iusedailyInitializeGoogleTag) return;
          window.dataLayer = window.dataLayer || [];
          const denied = {
            analytics_storage: "denied",
            ad_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied"
          };
          function gtag() { window.dataLayer.push(arguments); }
          window.gtag = window.gtag || gtag;
          gtag("consent", "default", denied);

          const googleOwnerKey = "iusedaily.google-analytics-consent";
          let googlePromptOpen = false;
          const setGoogleMode = (mode) => {
            if (window.iusedailyGoogleConsentMode === mode) return;
            window.iusedailyGoogleConsentMode = mode;
            window.dispatchEvent(new Event("iusedaily:google-consent"));
          };
          const rememberGoogleOwner = (ownsAnalytics) => {
            try {
              if (ownsAnalytics) localStorage.setItem(googleOwnerKey, "managed");
              else localStorage.removeItem(googleOwnerKey);
            } catch {}
          };
          const refreshGoogleConsent = () => {
            if (googlePromptOpen) return;
            const google = window.googlefc;
            const statuses = google?.ConsentModePurposeStatusEnum;
            let analytics;
            try {
              analytics = google?.getGoogleConsentModeValues?.()?.analyticsStoragePurposeConsentStatus;
            } catch {
              return;
            }
            if (!statuses || typeof analytics !== "number") return;
            if (analytics === statuses.CONSENT_MODE_PURPOSE_STATUS_GRANTED ||
                analytics === statuses.CONSENT_MODE_PURPOSE_STATUS_DENIED) {
              rememberGoogleOwner(true);
              setGoogleMode(analytics === statuses.CONSENT_MODE_PURPOSE_STATUS_GRANTED ? "granted" : "denied");
            } else if (analytics === statuses.CONSENT_MODE_PURPOSE_STATUS_NOT_CONFIGURED ||
                       analytics === statuses.CONSENT_MODE_PURPOSE_STATUS_NOT_APPLICABLE) {
              rememberGoogleOwner(false);
              setGoogleMode("local");
            }
          };
          window.iusedailyGoogleConsentMode = "checking";
          window.googlefc = window.googlefc || {};
          window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
          window.googlefc.callbackQueue.push({ CONSENT_MODE_DATA_READY: refreshGoogleConsent });
          window.googlefc.callbackQueue.push({
            CONSENT_API_READY: () => {
              window.__tcfapi?.("addEventListener", 0, (data, success) => {
                if (!success || !data) return;
                if (data.eventStatus === "cmpuishown") {
                  googlePromptOpen = true;
                  if (data.gdprApplies === true) rememberGoogleOwner(true);
                  setGoogleMode("waiting");
                } else if (data.eventStatus === "useractioncomplete" || data.eventStatus === "tcloaded") {
                  googlePromptOpen = false;
                  refreshGoogleConsent();
                }
              });
            }
          });
          window.iusedailyOpenGooglePreferences = () => {
            const google = window.googlefc;
            if (typeof google?.showRevocationMessage !== "function") return false;
            setGoogleMode("waiting");
            google.callbackQueue.push(() => google.showRevocationMessage());
            return true;
          };
          const finishDiscovery = () => setTimeout(() => {
            if (window.iusedailyGoogleConsentMode !== "checking") return;
            try {
              if (localStorage.getItem(googleOwnerKey) === "managed") {
                setGoogleMode("unavailable");
                return;
              }
            } catch {}
            setGoogleMode("local");
          }, 350);
          if (document.readyState === "complete") finishDiscovery();
          else window.addEventListener("load", finishDiscovery, { once: true });
          window.addEventListener("storage", (event) => {
            if (event.key === googleOwnerKey && event.newValue === "managed" &&
                ["checking", "local"].includes(window.iusedailyGoogleConsentMode)) {
              setGoogleMode("unavailable");
            }
          });
          window.iusedailyInitializeGoogleTag = (id, pageLocation) => {
            if (document.getElementById("iusedaily-google-tag")) return;
            gtag("consent", "update", { analytics_storage: "granted" });
            gtag("js", new Date());
            gtag("config", id, { send_page_view: false, page_location: pageLocation, page_referrer: "" });
            const script = document.createElement("script");
            script.id = "iusedaily-google-tag";
            script.async = true;
            script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
            document.head.prepend(script);
          };
        })();
      `}
    </Script>
  );
}
