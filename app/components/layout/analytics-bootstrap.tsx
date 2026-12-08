import Script from "next/script";

export function AnalyticsBootstrap() {
  return (
    <Script id="iusedaily-analytics-consent" strategy="beforeInteractive">
      {`
        (() => {
          if (window.iusedailyUpdateAnalyticsConsent) return;
          window.dataLayer = window.dataLayer || [];
          const denied = {
            analytics_storage: "denied",
            ad_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied"
          };
          function gtag() { window.dataLayer.push(arguments); }
          gtag("consent", "default", denied);
          window.iusedailyUpdateAnalyticsConsent = () => {
            gtag("consent", "update", { ...denied, analytics_storage: "granted" });
          };
        })();
      `}
    </Script>
  );
}
