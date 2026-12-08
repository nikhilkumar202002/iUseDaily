# iUseDaily GTM and GA4 integration report

Audit date: 8 December 2026

## Root cause

The deployed homepage and Cookie Policy returned HTTP 200 with `data-analytics-mode="paused"`. In a clean Chrome session on the production Cookie Policy, the consent UI saved the grant and the data layer queued `analytics_storage: granted`. After accepting and again after reloading, the browser made zero GTM or GA4 requests and `window.google_tag_manager` remained undefined. The root layout passes the build-time value of `IUSEDAILY_GTM_MEASUREMENT_READY === "true"` into the controller. The deployed value disables the app loader even when consent is granted. The deployed HTML establishes that the build was paused. It cannot distinguish an unset variable from any value other than `true`.

The previous app also loaded `/gtag/js?id=GTM-WDMGSKW9` and configured `G-3MM2JT8N1H` directly in application code. That path coupled measurement to a separate Google tag configuration rather than letting GTM own GA4. The currently published `/gtm.js` response returned HTTP 200 and referenced `G-3MM2JT8N1H`. Its resource had no route-event trigger and contained enabled automatic history detection, form and download collection, site-search rules, and automatic first-party data detection. With the new app loader and the current published runtime, Chrome attempted an automatic initial page view but sent no request for the test's client-side route event. A separate probe with synthetic URL markers showed that the current automatic page view and site-search hit can carry raw query and referrer data. The manually configured probe event carried the supplied clean URL and omitted the raw referrer. Collection requests were intercepted before delivery. [Published script](https://www.googletagmanager.com/gtm.js?id=GTM-WDMGSKW9) · [Enhanced measurement](https://support.google.com/analytics/answer/9216061) · [GA4 data privacy guidance](https://support.google.com/analytics/answer/6366371)

The previous Tag Assistant preview and deferred-hit status could not be reconstructed without the original preview session. The live build flag explains the current missing runtime and requests. The published tag configuration independently blocks the intended manual page-view strategy and makes an enabled production release unsafe until corrected. Wrangler serves the generated `out/` directory as static assets. The audit found no app-side server-side tag proxy and sampled live responses showed no active gateway loader or CSP header blocking the tag. [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)

## Tracking and consent

| Before | After |
| --- | --- |
| Denied defaults, the local consent store, and the existing Google Privacy & Messaging bridge | Same consent sources and UI. The inline root `beforeInteractive` bootstrap queues all four denied defaults once before hydration. |
| Build flag and consent gated a Google tag alias loader and browser-side GA4 configuration | Build flag, applicable analytics consent, and the public route allow-list gate one asynchronous standard `gtm.js` request. On startup the app queues `gtm.js`, then `iusedaily_analytics_ready` with the initial canonical URL context. It leaves GA4 tag configuration and event delivery to GTM. |
| A separate client component called `gtag("event", "page_view", ...)` | The App Router controller emits `iusedaily_page_view` once per canonical route transition. It takes the pathname from Next.js and uses the existing public route catalog. GTM maps the event to GA4 `page_view`. |

On arrival the queue sets `analytics_storage`, `ad_storage`, `ad_user_data`, and `ad_personalization` to `denied`. The app updates `analytics_storage` from the saved local analytics choice or from Google Privacy & Messaging when the CMP owns the choice. A saved local advertising preference continues to be stored for the UI. Applicable advertising consent remains with the existing CMP. A first grant or a restored grant can initialize GTM as soon as the consent source resolves. The loader uses a single script and startup event and skips an already-detected copy of the same container. There is no consent-independent GTM iframe. [Google basic Consent Mode](https://developers.google.com/tag-platform/security/concepts/consent-mode) · [Google web container installation](https://support.google.com/tagmanager/answer/14847097)

Rejection leaves GTM unloaded. On withdrawal from a document that initialized this app's container, the controller sets the GA4 property opt-out flag, queues the denied update, and reloads the document to clear the executing container. The existing consent store retains the new choice. The opt-out flag also pauses measurement while CMP consent is unresolved and when leaving the measured route scope. A browser-cached document pauses on exit and rechecks consent on restoration. Withdrawal stops future collection. Requests already transmitted and Google Analytics cookies already on disk are outside that operation. [Google tag privacy settings](https://developers.google.com/tag-platform/security/guides/privacy)

The only app-supplied measurement fields are `page_location` and `page_referrer`. They contain canonical public URLs, with an empty referrer for the first view in a document. The controller does not read the raw referrer, search parameters, fragments, form values, tool inputs or outputs, uploaded files, filenames, passwords, or tokens. Query-only and fragment-only changes do not emit page views. Google-side tags must use the canonical fields and disable automatic collectors as described below. [GA4 manual page views](https://developers.google.com/analytics/devguides/collection/ga4/views)

## Files changed

| File | Change |
| --- | --- |
| `app/components/layout/analytics-bootstrap.tsx` | Keeps the early Consent Mode defaults and CMP bridge. Removes the Google tag alias loader and direct GA4 configuration. |
| `app/components/layout/analytics-consent.tsx` | Exposes the existing stored-choice reader for the controller's browser-cache restore check. The UI is unchanged. |
| `app/components/layout/analytics-tag-manager.tsx` | Loads the standard container once after consent, emits canonical route events, and disables collection on withdrawal. |
| `app/components/layout/google-measurement.tsx` | Removed the old direct GA4 page-view component. |
| `app/config/analytics.ts` | Documents the existing release gate and the app's use of the measurement ID for GA4 opt-out only. |
| `GTM_GA4_INTEGRATION_REPORT.md` | Records findings, test results, and release instructions. |

The root layout, Next.js static export configuration, Wrangler configuration, AdSense verification and `ads.txt`, SEO metadata, sitemap, robots.txt, IndexNow, tools, and Cloudflare security settings were reviewed or preserved as applicable.

## Build-time settings

| Setting | Value and purpose |
| --- | --- |
| `NEXT_PUBLIC_GTM_ID` | Optional override. Defaults to `GTM-WDMGSKW9`. An invalid container ID fails the build. |
| `IUSEDAILY_GTM_MEASUREMENT_READY` | Set to the literal `true` for a consent-gated release only after validating the published GTM and GA4 settings. With no value, the export remains paused. |
| GA4 measurement ID | Configure `G-3MM2JT8N1H` in the GTM tags. The app has no GA4 environment variable or GA4 script. |

These settings are evaluated during the Next.js build. Changing only a deployed Worker's runtime variables will not change an existing static export.

## Required GTM and GA4 dashboard configuration

1. In GA4, open **Admin → Data streams → iUseDaily web stream** and confirm measurement ID `G-3MM2JT8N1H`. Turn **Enhanced measurement** off for this stream, including page changes based on browser history, site search, form interactions, file downloads, outbound clicks, scrolls, and video engagement. In the stream's **Configure tag settings**, turn off **Allow user-provided data capabilities** and review **Manage automatic event detection** for active collectors on the connected Google tag. Under **Admin → Data collection**, disable user-provided data collection for this property if it is enabled. Review the Google tag's destinations and keep only the intended GA4 destination for this installation. [Enhanced measurement settings](https://support.google.com/analytics/answer/9216061) · [Google tag settings](https://support.google.com/analytics/answer/12131703) · [User-provided data collection](https://support.google.com/analytics/answer/14077171)
2. In the editable GTM **Web** workspace for `GTM-WDMGSKW9`, create two **Data Layer Variable** variables, version 2, with names `page_location` and `page_referrer`. Create one **Google tag** with Tag ID `G-3MM2JT8N1H`. In **Configuration settings**, set `send_page_view` to `false` (Boolean), and set `page_location` and `page_referrer` to the corresponding data-layer variables. Set its trigger to a **Custom Event** named exactly `iusedaily_analytics_ready`. Use **Once per page** for this Google tag. Remove its old All Pages or Initialization trigger and pause any redundant Google tags for this installation. [Google tag setup in GTM](https://support.google.com/tagmanager/answer/9442095) · [GA4 manual page views](https://developers.google.com/analytics/devguides/collection/ga4/views)
3. Create one **Google Analytics: GA4 Event** tag with Measurement ID `G-3MM2JT8N1H` and Event Name `page_view`. Set its two event parameters `page_location` and `page_referrer` to the same data-layer variables. Trigger it only on the exact **Custom Event** `iusedaily_page_view`. Keep **Once per event** so each client navigation can fire. In **Advanced Settings → Consent Settings**, require `analytics_storage` on both GA tags for this basic consent setup. Remove any competing History Change, All Pages, or page-view tags. Keep ad, remarketing, conversion-linker, and user-data tags out of this measurement flow. Check that no Custom HTML, GTM variables, or tag settings read search terms, form fields, filenames, or built-in raw URL/referrer values. [GTM consent settings](https://support.google.com/analytics/answer/10718549) · [SPA page-view guidance](https://developers.google.com/analytics/devguides/collection/ga4/measure-spa-gtm)
4. In Tag Assistant Preview with the enabled export, confirm the denied defaults, the analytics grant before either GA tag fires, one Google tag on `iusedaily_analytics_ready`, and one GA4 event tag per `iusedaily_page_view`. Use synthetic query strings and a synthetic referrer to verify that Chrome's `/g/collect` requests send only the intended URLs, including no raw referrer on the initial hit. Confirm zero analytics requests before opt-in and after rejection or withdrawal. Publish the reviewed GTM version. Verify one page view per tested route in Chrome Network and GA4 DebugView or Realtime. [Consent debugging](https://developers.google.com/tag-platform/security/guides/consent-debugging)

If the ID only opens a Google tag destination or the workspace is inaccessible, have the account owner locate and verify the editable web container for that exact ID before enabling production. The public JavaScript response alone does not establish which workspace or account owns it.

## Verification

| Check | Result |
| --- | --- |
| Live Chrome audit | Production saved an explicit grant, including after reload. The deployed build stayed paused, made zero GTM or GA4 requests, and left `window.google_tag_manager` undefined. |
| Consent-gated Cloudflare build | `NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare --require-analytics` passed and generated 113 static pages. Served the output with local Wrangler static assets. |
| Chrome and simulated GTM tags | Zero analytics requests before consent and after fresh or saved rejection. Analytics-only acceptance initialized GTM without a reload. Saved consent initialized GTM once per new document. Withdrawal queued a denied update with opt-out active, cleared the runtime on reload, and prevented subsequent requests. A simulated managed CMP blocked a saved local grant until the CMP supplied a grant. |
| Page views with simulated tags | Intercepted 10 GA4-shaped browser requests for the homepage, All Tools, category list and detail, PDF Merge, guide list and detail, browser Back and Forward, and a reload. The same-document sequence reused one container. Query-only and fragment changes emitted no view. Request data had the intended destination and canonical referrers and contained neither the synthetic search marker nor the uploaded filename marker. |
| Chrome and Google's current published runtime | Google's standard script loaded after consent and initialized `window.google_tag_manager["GTM-WDMGSKW9"]`. The runtime attempted one automatic initial page view to `G-3MM2JT8N1H` with analytics storage granted and ad storage denied. The app queued a manual Privacy page view after client-side navigation, and the published runtime made no corresponding collect request. All collection requests were intercepted. |
| Repository checks | `pnpm lint`, `pnpm exec tsc --noEmit --incremental false`, `pnpm test` (40 QA checks and 93 automated tests), `pnpm seo:audit` (zero errors or warnings), and the Wrangler-served static smoke test (107 public canonical routes) passed. |

## Remaining work and deployment

The GTM and GA4 dashboard changes remain outstanding. Authenticated Tag Assistant preview, GA4 ingestion, and the live regional CMP were not verified. Keep the production gate paused until the dashboard configuration and privacy checks above pass. The repository was not committed, pushed, or deployed.

After the account changes are published and verified, build in the approved Cloudflare release environment and run its existing deployment command manually:

```sh
NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare --require-analytics
pnpm seo:audit
pnpm exec wrangler deploy
```

For Workers Builds, supply those variables to the build step and use `pnpm build:cloudflare --require-analytics` as the build command. Keep Cloudflare Google Tag Gateway disabled and leave AdSense settings as they are. After release, repeat the browser checks on the production homepage, All Tools, a category, a tool and a guide. To pause measurement again, rebuild without `IUSEDAILY_GTM_MEASUREMENT_READY=true` and release that export. [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
