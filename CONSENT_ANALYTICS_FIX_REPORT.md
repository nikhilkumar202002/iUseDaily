# iUseDaily consent and analytics fix

## Production root cause

The production homepage, Cookie Policy and PDF Compressor returned HTTP 200. The HTML carried `GTM-WDMGSKW9`, the local consent bootstrap and an explicit `enabled: false` on the analytics controller. The Cookie Policy also showed that measurement was paused. The Cloudflare build resolves the enablement value from `IUSEDAILY_GTM_MEASUREMENT_READY`. The deployed value establishes that the loader was paused. It cannot establish whether the build variable was omitted or set to false.

The denied Consent Mode v2 defaults were correct. The controller returned before it could load GTM even for a saved analytics grant. That explains the missing `gtm.js` request and undefined `google_tag_manager`. The previous preferences section also hid the grant button in a paused build and offered only one optional category. A tag installation test that has never opted in will continue to see no GTM by design. [Google basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic)

## AdSense Privacy & Messaging review

The repository and sampled public HTML have the existing AdSense verification script on the homepage and the existing ads.txt. A clean Chrome probe of the live homepage and Cookie Policy, with external measurement intercepted, detected no Privacy & Messaging request, `googlefc` or `__tcfapi` in that session. This does not establish dashboard settings or regional behavior. Google can show different messages according to publisher setup, location and prior choices. No account credentials or dashboard access were available. [How Google’s CMP works](https://support.google.com/adsense/answer/16918505)

The implementation expands the existing inline Cookie Policy settings. It adds no banner, CMP, ad slot or new AdSense script. The app does not write a TCF signal, claim certification, or grant Google advertising consent from a local preference. Where Google serves a Privacy & Messaging prompt, its controls continue to govern AdSense advertising consent. The link to the homepage uses the project's full-navigation wrapper to preserve isolation of the existing verification loader. [Google-certified CMP requirements](https://support.google.com/adsense/answer/13554116)

## Implementation and consent behavior

| Choice | What happens |
| --- | --- |
| First visit | The data layer queues denied defaults for `analytics_storage`, `ad_storage`, `ad_user_data` and `ad_personalization`. No analytics tag or GA4 request. |
| Accept All | Saves both local preferences. Analytics may run if the build is enabled. This records the advertising preference without making an AdSense consent grant. |
| Reject All | Saves denial for both optional categories. If the official GTM container is already running, a fresh document stops it. Active tabs reload after withdrawal. |
| Manage Preferences | Native disclosure with labelled controls for Necessary, Analytics and Advertising cookies. Necessary is always on and read-only. Optional controls can be selected independently. |
| Save Preferences | Applies the chosen options. A same-tab preference change updates the interface immediately. An analytics consent change in an enabled build reloads to apply the new permission. Saving the same choice avoids a reload. |
| Analytics only | Loads GTM only in an enabled build. Consent Mode updates `analytics_storage` to granted. |
| Advertising only | Saves the local advertising choice. It does not load GTM or issue a Google advertising consent grant. |
| Previous analytics grant | The older `granted` value is treated as analytics-only. It does not authorize advertising. |
| Paused build | Preferences remain editable. Neither a saved grant nor a new acceptance triggers GTM until the build is enabled. |

The accessible footer link points to `/cookies#cookie-preferences`. The controls use the existing blue, focus styles, and light/dark design tokens. The app’s Google consent update now changes only `analytics_storage`. It leaves any separate, verified advertising signals to Google Privacy & Messaging.

The official GTM loader and canonical route allow-list are unchanged. The application emits `iusedaily_page_view` on the initial permitted view and each canonical path transition without including queries, fragments, raw referrers, filenames, file contents or tool values. There is no standalone GA4 script.

## Published GTM risks and test results

The currently published container references both `G-3MM2JT8N1H` and `G-VTPJSE5TQS`. Its published configuration still includes history-based page views and enhanced measurement for site search, form interactions and file downloads, among other automatic events. It does not include an `iusedaily_page_view` trigger. These settings can duplicate page views and expose search terms, form destinations or filenames. [Enhanced measurement parameters](https://support.google.com/analytics/answer/9216061) · [Google guidance on avoiding PII](https://support.google.com/analytics/answer/6366371)

| Test | Result |
| --- | --- |
| Lint, TypeScript, existing tests | Passed. 40 QA checks and 93 automated tests. |
| Cloudflare static builds | Enabled diagnostic build and default paused build passed. |
| Clean desktop Chrome | Defaults denied. Footer link and keyboard disclosure worked. Reject All persisted through reload. Analytics-only consent loaded one official container per document. |
| Clean mobile Chrome, dark theme | Footer and controls fit at 390 px. Accept All persisted both interface choices. Advertising-only after withdrawal stayed unmeasured. |
| Existing saved consent | Legacy analytics grant loaded GTM only in the enabled build and left the advertising checkbox clear. |
| Paused build | Accept All persisted both choices and produced zero GTM or GA4 attempts. |
| Controlled GA4 fixture | Intercepted one clean request per canonical view. Query and fragment changes produced zero additional requests. Synthetic search and filename markers were absent. Withdrawal stopped both tabs. |
| Actual published GTM | Enabled local export loaded the real container after explicit acceptance. One initial GA4 request was attempted for each listed destination. Both requests were intercepted before delivery. No Chrome console errors or CSP violations in passing runs. |
| Static audit and smoke test | SEO audit passed with zero errors or warnings. All 107 canonical routes passed the Cloudflare smoke test. The build retained site verification files, ads.txt and IndexNow. |

The controlled single-destination test verifies the website’s event contract, and the actual-container test verifies initialization and attempted destination routing. Neither establishes delivery to GA4 Realtime.

## Modified files

- `app/components/layout/analytics-consent.tsx` for persisted category choices, legacy migration, accessible controls and withdrawal.
- `app/components/layout/analytics-bootstrap.tsx` for analytics-only consent updates.
- `app/(marketing)/cookies/page.tsx` for the existing preferences section, scope and anchor.
- `app/components/layout/footer.tsx` for the Cookie Preferences link.
- `CONSENT_ANALYTICS_FIX_REPORT.md` for findings and deployment instructions.

## Deployment instructions

1. In AdSense, inspect **Privacy & messaging** for the approved site, applicable regions, and access to Google’s preference or revocation UI. Retain the existing Google consent configuration and keep ads inactive during review.
2. In GTM and GA4, confirm the intended destination and remove unintended destinations or duplicate triggers. Set `send_page_view=false` on the one Google tag, disable history-based page views and enhanced measurement that collects site search, form or download data, and map one GA4 `page_view` tag to the app’s `iusedaily_page_view` event. Use only the supplied canonical location and referrer. Inspect custom tag variables for input, file and URL capture. [Google SPA page-view guidance](https://developers.google.com/analytics/devguides/collection/ga4/measure-spa-gtm)
3. Preview the corrected container with Tag Assistant. Verify the four defaults, analytics-only permission, clean events and withdrawal. After account configuration is verified, build with `NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare`, run `pnpm seo:audit`, and use the approved Cloudflare deployment workflow. The variables belong in the build environment. A runtime-only Worker setting will not update a static export.
4. After release, use Tag Assistant and GA4 Realtime to verify the intended single destination in an opted-in browser. Analytics stays paused by default pending those account changes. No deployment or publication of account settings was initiated.
