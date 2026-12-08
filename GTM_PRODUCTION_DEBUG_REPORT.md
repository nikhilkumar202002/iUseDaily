# iUseDaily production GTM and GA4 debugging

## Confirmed root cause

The production homepage, Cookie Policy and PDF Compressor returned HTTP 200 and all serialized `GTM-WDMGSKW9` with `enabled: false`. They already use the account-supplied `/gtag/js` implementation and the current Cookie Preferences interface. The local source and the default `out/` export match that behavior. The site’s static build sets `enabled` from `IUSEDAILY_GTM_MEASUREMENT_READY`. The tested production documents were built in paused mode. The served HTML does not establish whether the variable was omitted or explicitly set to false.

A clean Chrome session could reject measurement, enable analytics only, reload with the saved preference and withdraw. In all cases the four defaults were denied, `window.google_tag_manager` stayed undefined, and there were zero GTM or GA4 requests. Preferences hydrated correctly. The production-readiness flag, independently of the consent choice, prevented the loader from running. A new visitor who has not opted in should also remain untagged when measurement is enabled, as required by basic consent mode. The paused production build will remain undetected after opt-in until its build mode changes. [Google basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic)

## Tracking IDs and active configuration

| ID | Source and role |
| --- | --- |
| `GTM-WDMGSKW9` | The only Google Tag Manager ID installed by the application. It is the default in `app/config/analytics.ts` and appears in local and production HTML as configuration. Google served both loader URLs for this ID with HTTP 200. |
| `GTM-NTDJF5TC` | The secondary account container supplied in the brief. It was not found in executable repository code, the generated site or the tested production pages. Its public Google loader returned HTTP 200 and references the secondary GA4 destination. The primary script did not reference this container ID. |
| `G-3MM2JT8N1H` | The intended GA4 destination, referenced in the primary published Google script. It is not a standalone installation in the application. |
| `G-VTPJSE5TQS` | A second GA4 destination referenced by both published containers. A clean local opt-in loaded the primary container alone and still attempted a hit to this ID. This places the second destination in Google's published configuration rather than a second application loader. |

The runtime code is confined to the root layout, `app/config/analytics.ts`, the bootstrap, analytics controller, preference store and measurement component. The footer links to the existing Cookie Policy controls. Consent defaults are queued before hydration. Only an explicit analytics grant on an enabled public route can initialize the tag. Advertising consent remains separate. The application sends a custom `iusedaily_page_view` data-layer event containing the canonical pathname URL and a sanitized previous location. It sends no search query, fragment, raw referrer or tool input. There is no separate GA4 snippet or second GTM install.

The installed endpoint is `https://www.googletagmanager.com/gtag/js?id=GTM-WDMGSKW9`, matching the account-provided upgraded snippet with `js` and `config` commands. The app asks Google to suppress an automatic configuration page view because the dedicated route event owns page views. The browser should show `/gtag/js` for this installation. A filter restricted to literal `/gtm.js` would miss the request. Both endpoints returned HTTP 200, and the local browser loaded the account-supplied endpoint with HTTP 200. [Google guidance for the gtag.js snippet](https://support.google.com/analytics/answer/17231523) · [Google tag setup](https://developers.google.com/tag-platform/gtagjs)

The primary published script currently includes automatic history-based page views and enhanced site search, form interaction and download measurement. It does not contain the `iusedaily_page_view` trigger. The browser observed automatic initial page views sent toward both destinations even with the application's suppression setting, and no further GA4 request for the tested client-side route transition. The application-side fixture passed for one view per canonical page. The production GTM/GA4 setup therefore needs to be corrected before enabling the export. [Enhanced measurement settings](https://support.google.com/analytics/answer/9216061)

## Cloudflare and Privacy & Messaging

The production HTML used `cache-control: public, max-age=0, must-revalidate`. The homepage returned a Cloudflare cache hit and sampled secondary routes returned misses, and both served `enabled: false`. No enforced or report-only CSP header, CSP meta tag or Rocket Loader markup appeared on the sampled documents. Fresh Chrome ran without user-installed extensions and reported no CSP violations. The public evidence did not support cache, hydration, CSP, Rocket Loader or an extension as the cause. Cloudflare dashboard settings were unavailable for inspection. A separate Cloudflare Insights beacon appeared on the live site and was not a GTM installation. [Cloudflare Rocket Loader](https://developers.cloudflare.com/speed/optimization/content/rocket-loader/)

The existing homepage AdSense verification and ads.txt remain intact. The sampled initial HTML has no separate Privacy & Messaging loader. A prior live browser probe running the existing AdSense loader on this site observed no `googlefc`, `__tcfapi` or Funding Choices request in that sampled context. The current deterministic live consent test stubbed AdSense verification and did not test region-specific display. No authenticated AdSense settings were available. The site’s preferences neither substitute for Google’s certified CMP nor grant advertising consent. [Google’s CMP behavior](https://support.google.com/adsense/answer/16918505)

## Code changes and build environment

- `app/layout.tsx` adds `data-analytics-mode` to the rendered document, with `paused` or `consent-gated` describing the build mode. The marker contains no visitor data. The existing single bootstrap from the preceding request is preserved.
- `scripts/build-static.mjs` prints the resolved mode from the exported HTML. The optional `--require-analytics` check rejects a paused build when the operator explicitly expects analytics and leaves the previous `out/` intact.
- `GTM_PRODUCTION_DEBUG_REPORT.md` records the evidence and handoff.

`NEXT_PUBLIC_GTM_ID` defaults to `GTM-WDMGSKW9`. `IUSEDAILY_GTM_MEASUREMENT_READY` must equal `true` in an analytics-enabled build. Both settings are resolved while Next.js generates static files. The build script forwards shell variables and stages supported Next.js `.env` files. No project `.env` file was present in the inspected working directory. Cloudflare Worker runtime variables cannot change existing static HTML. The GA4 ID and destination settings belong to Google Tag Manager and Analytics. No GTM IDs, ad scripts, account configuration, sitemap, robots or IndexNow settings changed in this round.

## Verification

| Test | Result |
| --- | --- |
| Live Chrome, clean session | Homepage and Cookie Policy HTTP 200. Cookie Preferences linked from the footer. Reject All, Analytics only, reload and withdrawal updated and persisted choices. Zero GTM/GA4 requests and zero console errors or CSP violations in the passing run. |
| Enabled local export with real published Google script | `/gtag/js?id=GTM-WDMGSKW9` returned HTTP 200 and initialized `window.google_tag_manager` after explicit acceptance. Exactly one container load. Initial `page_view` request attempts named both GA4 destinations. No further GA4 attempt during the tested pathname/query transitions. All measurement requests were intercepted before delivery. |
| Enabled local export with controlled single-destination fixture | No requests before consent or after rejection. Consent defaults preceded the analytics grant, `js` and `config`. One clean view per initial route, path change and return navigation. Query and fragment changes caused no view and synthetic sensitive markers did not appear in the payload. Withdrawal stopped both tabs. Mobile, dark mode and existing analytics preferences were also verified. |
| Build diagnostics | Enabled build passed `--require-analytics`. An explicitly paused build with that expectation exited nonzero and preserved the enabled `out/`. A regular paused Cloudflare build succeeded. |
| Test suite | Lint, TypeScript, 40 QA checks and 93 automated tests passed. The final export passed the SEO audit and the 107-route local Cloudflare smoke test. |

The browser evidence confirms only local runtime behavior and attempted routing. GA4 Realtime, DebugView, GTM Workspace drafts and authenticated destination permissions were unavailable. The test did not submit hit data to either property.

## Account changes and release instructions

1. In the Google tag associated with `GTM-WDMGSKW9`, confirm `G-3MM2JT8N1H` is the sole intended iUseDaily destination. If the secondary property is used elsewhere, remove or scope only the iUseDaily destination assignment. Leave unrelated properties and the secondary container intact.
2. In the primary GA4 stream, disable automatic history-based views and enhanced Site Search, Form Interactions and File Downloads. Review outbound clicks and other custom tags or variables that might capture raw URLs or tool inputs. Disable the Google tag's automatic initial page view and remove duplicate page-view triggers. Configure one GA4 Event tag with event name `page_view`, triggered by `iusedaily_page_view`. Map only canonical `page_location` and `page_referrer` from the data layer. [Google guidance on SPA page views](https://developers.google.com/analytics/devguides/collection/ga4/measure-spa-gtm)
3. Preview the corrected primary container in Tag Assistant against an enabled test build. With consent rejected, expect no tag. With consent granted, expect one container, one initial request and one request per route change to the intended stream. Test withdrawal and verify no synthetic private query or filename appears in request parameters. Confirm AdSense Privacy & Messaging separately in its dashboard and keep advertisements disabled.
4. After the verified container is published, create and audit the release with the build-time settings below. Use the existing Cloudflare release workflow only when deployment is approved, retaining the same build variables. Confirm the served `data-analytics-mode="consent-gated"` marker afterwards and validate the opted-in session in Tag Assistant and GA4 Realtime.

```sh
NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare --require-analytics
pnpm seo:audit
```

No commit, push, Cloudflare deployment or Google account change was initiated by this session. Production should remain paused until the published destination and event settings are corrected.
