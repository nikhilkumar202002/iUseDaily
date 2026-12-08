# iUseDaily GTM runtime fix

## Root cause on production

The deployed homepage, Cookie Policy, and PDF Compressor had the correct container ID, `GTM-WDMGSKW9`, and serialized the analytics controller with `enabled: false`. That value comes from `IUSEDAILY_GTM_MEASUREMENT_READY` at static build time. It is false unless the build receives the exact value `true`. The available evidence establishes the effective build value. It does not establish whether the Cloudflare build variable was unset or explicitly false.

The controller returned before rendering the lazy GTM component. The previous data-layer initializer was inside that component, so the same branch also kept `window.dataLayer` undefined. A production Chrome test with a saved analytics grant reproduced both undefined globals and zero GTM requests. The Cookie Policy hydrated and showed the saved preference, so hydration reached the application. No enforced CSP, report-only CSP, CSP meta tag or Rocket Loader markup appeared on the sampled responses. The test recorded zero CSP violations. Cloudflare dashboard optimization settings were unavailable for inspection. No hosting or security settings were changed.

## Runtime changes

- The root layout now uses a local `next/script` bootstrap with `beforeInteractive`. It creates or reuses `window.dataLayer` and queues denied defaults for analytics storage, ad storage, ad user data and ad personalization before hydration. It sends no network request and grants nothing.
- The existing public-route controller still requires the static readiness flag, an explicit browser grant, a recognized public pathname, and the local consent bootstrap. Once those conditions are met, it lazy-loads the official Next.js `GoogleTagManager` component. Only analytics storage moves to granted, before the official component executes its `afterInteractive` scripts. Private routes and error pages do not load GTM. A no-JavaScript tracking iframe would bypass the browser consent decision and is omitted. [Google basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic) · [Next.js GTM component](https://nextjs.org/docs/app/guides/third-party-libraries#google-tag-manager)
- The Cookie Policy now distinguishes granting, explicitly rejecting, and withdrawing optional measurement. Rejection and withdrawal persist as denied. Existing saved grants remain recognized. Withdrawal reloads the current document and other tabs with a running container so they stop executing it.
- The app still emits one `iusedaily_page_view` per public pathname transition. Query and fragment changes are excluded. Only the canonical location and preceding canonical referrer are supplied. No standalone GA4 tag, new ad placement, or tool-input tracking was added.

## Browser verification

Tests used Chrome through Playwright against the generated static site served by local Wrangler. Google analytics collection requests were intercepted, so no test events reached either analytics property. The actual Google script was fetched separately for the published-container test.

| Test | Observed result |
| --- | --- |
| Existing production with a saved grant | GTM ID present, `enabled: false`, no GTM request, both globals undefined. Cookie preference UI hydrated. |
| Enabled static build, fresh visitor or explicit rejection | `window.dataLayer` contained the four denied defaults. No GTM request, no GA4 request, and no `window.google_tag_manager`. |
| Enabled static build, actual published GTM | One `gtm.js` request after opt-in. `window.google_tag_manager["GTM-WDMGSKW9"]` became available. The container attempted `page_view` requests addressed to `G-3MM2JT8N1H` **and** `G-VTPJSE5TQS`. Both requests were intercepted. |
| Enabled static build, controlled single-destination fixture | Consent default preceded the analytics-only update and GTM startup. One request to the expected destination per initial view, pathname change, and return navigation. No new event on query or fragment changes. Synthetic email and filename markers were absent from the measurement payloads. |
| Withdrawal and multiple tabs | A saved grant loaded once per tab. Withdrawal persisted denial and stopped both tabs from reloading GTM or emitting new events. |
| Paused static build, saved grant | The local data layer initialized with denied defaults. No GTM or GA4 requests and no Tag Manager runtime. |
| Browser errors and CSP | No console errors or CSP violations in the passing runtime runs. |

The published GTM resource also contained history-based page views and enhanced measurement for search, forms, downloads and outbound links. It did not contain the `iusedaily_page_view` trigger. The real-container request test proves initialization and correct routing to the requested GA4 ID, while also exposing the second destination. The controlled fixture verifies the app’s single-event contract. Neither test establishes receipt in GA4 Realtime.

Lint, TypeScript, 40 QA checks, 93 automated tests, both Cloudflare static builds, the static SEO audit and the 107-route smoke test passed. Static output retained the AdSense verification, ads.txt, Search Console and Bing verification, IndexNow key, sitemap and robots.txt.

## Modified files

- `app/layout.tsx` and `app/components/layout/analytics-bootstrap.tsx` install local Consent Mode defaults before hydration.
- `app/components/layout/analytics-tag-manager.tsx` requires completed local initialization before loading the existing official container.
- `app/components/layout/google-measurement.tsx` applies the analytics-only consent update before the vendor script.
- `app/components/layout/analytics-consent.tsx` persists explicit grant, rejection and withdrawal through the existing Cookie Policy.
- `GTM_RUNTIME_FIX_REPORT.md` records evidence and the release procedure.

## Deployment instructions

1. In GTM and GA4, confirm whether the second destination `G-VTPJSE5TQS` is intended. Remove it from this site's measurement configuration if it is unintended. Make the GA4 page-view tag for `G-3MM2JT8N1H` fire only from `iusedaily_page_view`, with `page_location` and `page_referrer` mapped from the data layer. Set the Google tag’s automatic configuration page view to off with `send_page_view=false`. Disable history-based page views and enhanced measurement for searches, forms, downloads and outbound links. Keep advertising consent denied. [GA4 SPA setup](https://developers.google.com/analytics/devguides/collection/ga4/measure-spa-gtm) · [Enhanced measurement settings](https://support.google.com/analytics/answer/9216061?hl=en)
2. Preview the updated GTM configuration against an enabled test build in Tag Assistant. Verify the destination, one event per pathname change, and no sensitive parameters. Publish the verified container in the account.
3. Set `NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9` and `IUSEDAILY_GTM_MEASUREMENT_READY=true` in the Cloudflare **build** environment or release shell. Run `pnpm build:cloudflare` and `pnpm seo:audit`. Confirm the new static export has `enabled: true` before using the existing Cloudflare release procedure. Worker runtime variables cannot alter a completed static export.
4. Once released, opt in through the Cookie Policy in a fresh browser. Verify `gtm.js`, `window.google_tag_manager`, exactly one clean request for the intended destination, and corresponding activity in GA4 Realtime. A Tag Assistant run without consent should remain untagged.

The repository defaults to a paused build until the published account configuration is corrected. No Git commit, push, production deployment or tag publication command was run by this session. The Git reflog recorded a commit and push by a separate process during verification.
