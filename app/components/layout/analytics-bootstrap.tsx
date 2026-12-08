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
          gtag("consent", "default", denied);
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
