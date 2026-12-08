# iUseDaily GTM consent handler fix

## Confirmed root cause

A fresh Chromium session on production PDF Compressor returned HTTP 200 and showed the cookie banner. The page reported `data-analytics-mode="paused"`, the consent source was local, and `window.gtag` already existed. Clicking Accept All persisted `iusedaily.analytics-consent="all"` immediately. Reload preserved that value. In both cases, the data layer still contained only the four denied defaults and the browser made zero Google tag or GA4 requests.

Accept All and Save Preferences share the local storage writer and external-store notification. The controller already accepted an analytics-only grant. The code tied the Google Consent Mode update to the tag loader, which only ran when the static build set `IUSEDAILY_GTM_MEASUREMENT_READY=true`. A paused build skipped both the consent update and the script request. The reproduced failure did not require an advertising grant, a CMP decision or a data-layer reset.

## Modified files

| File | Change |
| --- | --- |
| `app/components/layout/analytics-bootstrap.tsx` | Added an idempotent analytics consent update via `window.gtag` and the existing data layer. The single tag loader also calls it to guarantee that the update precedes initialization. |
| `app/components/layout/analytics-tag-manager.tsx` | Applies the resolved analytics preference independently of the measurement build flag. Checks the existing CMP state before using a local grant and retains the existing reload on withdrawal if the tag is active. |
| `GTM_CONSENT_HANDLER_FIX_REPORT.md` | Records the investigation, test evidence and remaining external work. |

The app updates only `analytics_storage`. The three advertising defaults remain denied and the existing certified CMP still controls any applicable advertising grants. The existing banner, dedicated privacy controls and single configured Google loader were preserved. The expected script URL for this account-supplied integration is `https://www.googletagmanager.com/gtag/js?id=GTM-WDMGSKW9`. There is no additional `gtm.js` or standalone GA4 installation. [Google basic consent-mode guide](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic)

## Browser evidence

| Scenario | Chromium result on generated Cloudflare output |
| --- | --- |
| Fresh visitor and rejection | Four denied defaults. No grant update or tag request. Rejection persisted on reload. |
| Accept All with analytics paused | Exactly one analytics grant update, zero tag and measurement requests. Reload reapplied the saved grant. Withdrawal changed the queued analytics state back to denied. |
| Analytics-only, Accept All and saved choices with measurement enabled | Consent default preceded the grant, which preceded initialization. One configured script request per opted-in document. No second grant or script on route navigation. Tested on desktop and mobile, including legacy consent restoration. |
| Withdrawal | No additional script requests or measurement events once consent was withdrawn. The active document and a second open tab reloaded without the tag. A Google CMP fixture verified that the managed decision controlled tag initialization and withdrawal. |
| Correct destination, route changes and data handling | A controlled tag fixture fired actual browser requests that were intercepted before delivery. It confirmed one `page_view` to `G-3MM2JT8N1H` per measured public path change, with no extra event for query or fragment changes. Synthetic query and filename markers were absent. The event contract passes only canonical URLs and a prior measured public path. |
| Google's published script | Google returned HTTP 200 and `window.google_tag_manager` initialized after opt-in. Its actual JavaScript attempted initial `page_view` requests to both `G-3MM2JT8N1H` and `G-VTPJSE5TQS`. It did not send a page view on the tested client-side path change. Both collection attempts were intercepted before delivery. No console errors or CSP violations were observed in these tests. |

## Checks and remaining blockers

- Lint, TypeScript and all 93 existing tests passed.
- The static SEO audit found zero errors or warnings across 109 pages. The static smoke test verified 107 public routes and their canonical URLs.
- Both the default `pnpm build:cloudflare` and the consent-gated diagnostic build passed. The default build remains paused and continues to preserve verification assets, Ads.txt, SEO configuration and IndexNow integration.
- The app-side fix is ready for review. Keep measurement paused until the published Google tag sends only to `G-3MM2JT8N1H` and is configured to emit a single sanitized `page_view` from `iusedaily_page_view`. Check the published tag and stream for automatic page views, site search, form interactions, and downloads that can collect tool or URL data. The live CMP and the Google account settings could not be verified.
- After account changes, verify the corrected configuration in Tag Assistant and GA4 Realtime. The diagnostic build uses `NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare --require-analytics`. These settings are evaluated during the static build. Actual delivery to GA4 remains unverified.
