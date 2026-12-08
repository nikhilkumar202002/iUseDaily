# iUseDaily cookie consent implementation report

## Confirmed root cause

Before this change, the only way to give analytics consent was to open the Cookie Policy. Public tool pages had no prompt, and the footer navigated to the policy. Separately, the production export had analytics paused at build time. Even a saved grant could not start the container in that build. The denial defaults and initialized data layer were expected.

Production requests to the homepage, Cookie Policy and PDF Compressor returned HTTP 200 and the paused build flag. Fresh Chrome sessions with India and Germany locale and timezone settings showed the data layer on PDF Compressor, with no global prompt, Google Tag Manager runtime or Google analytics request. The test used one network location. The homepage contains the existing AdSense verification script. The sampled static pages did not contain a separate certified CMP loader. The AdSense dashboard, its published regions and its live message coverage were unavailable for verification.

## Implementation

| Files | Changes |
| --- | --- |
| `app/components/layout/cookie-consent.tsx`, `footer.tsx` | Added the global consent prompt and footer entry. The preferences dialog uses native modal focus management, Escape dismissal and a permanent Cookie Policy link as fallback. Acceptance and rejection have equal styling. Both policy links are available from the prompt and dialog. |
| `app/components/layout/analytics-consent.tsx`, `analytics-tag-manager.tsx` | Shared stored choices across the banner, modal and existing policy controls. Kept the Google loader limited to the public route registry and enabled measurements. A definitive withdrawal reloads documents that had loaded the tag. |
| `app/components/layout/analytics-bootstrap.tsx`, `google-privacy-messaging.ts` | Queued the four denied Consent Mode v2 defaults before tracking. Integrated the official Google Privacy & Messaging readiness and revocation callbacks. Exposed the current CMP state to the consent UI and measurement gate. |
| `app/(marketing)/cookies/page.tsx`, `app/(marketing)/privacy/page.tsx` | Documented how to change or withdraw consent, the role of Google Privacy & Messaging and the data used for page views. |

Local consent is stored in `iusedaily.analytics-consent`. A previous analytics-only grant remains analytics-only. Essential cookies are shown as always active. A locally saved advertising preference does not authorize Google advertising. The app keeps all three advertising signals denied by default and leaves applicable advertising updates to the existing certified CMP. There are no site-managed ad placements.

The app uses Google's published consent status for analytics ownership and the message visibility signal to hide its own prompt while the certified CMP is open. It uses local choices when the provider reports analytics is outside its scope or no provider signal arrives on a fresh browser. If the CMP was already detected for this browser and a later page cannot reach it, measurement stays off and Cookie Preferences points to the homepage for Google's controls. Geographic decisions come from the CMP. Actual coordination depends on the certified CMP being available on direct entries to the pages where it is required. [Google Privacy & Messaging JavaScript API](https://developers.google.com/funding-choices/fc-api-docs)

The existing single `/gtag/js?id=GTM-WDMGSKW9` loader runs only when the static build enables measurement and analytics consent is granted. The app emits one `iusedaily_page_view` per measured public path change within a document. The event uses the canonical origin and path and the previous measured path. It excludes query strings, fragments, uploaded filenames, tool inputs and outputs. This application-level filter does not control what a published Google tag or enhanced measurement stream collects independently. [Google basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic)

## Verification

| Check | Result |
| --- | --- |
| `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm test` | Passed. All 93 tests passed. |
| `pnpm build:cloudflare` | Passed. Default export remained paused. All 107 sitemap pages included the footer preference entry and build marker, with no direct Google loader in the static HTML. |
| Consent-gated Cloudflare build | Passed with `--require-analytics`. Tested using the generated assets served by local Cloudflare Workers tooling. |
| Local Chromium, India locale and timezone | Light desktop and dark mobile layouts. Verified first visit, equal choice buttons, both links, rejection and persistence, analytics-only consent, Accept All, preferences reopening, withdrawal across tabs, legacy grants, keyboard focus and Escape dismissal. |
| Local Chromium, Germany locale and timezone | Simulated the official Google CMP API. Verified no overlapping app prompt, rejection, Google preferences reopening, consent and persistence, and withdrawal. This fixture did not test a published Google message or European IP geolocation. |
| Controlled measurement fixture | One loader per opted-in document. One sanitized page view per distinct client-side path change, zero extra on query or fragment changes. Synthetic query and filename markers were absent from the intercepted measurement payloads. No console errors or CSP violations in the tested flows. |
| Published Google tag on the local consent-gated export | Google returned HTTP 200 for the primary script, and the Chrome runtime initialized after consent. Real Google JavaScript attempted one initial `page_view` for **each** of `G-3MM2JT8N1H` and `G-VTPJSE5TQS`. The tested client-side path change produced no GA4 request. Collection requests were intercepted so they could not affect live properties. GA4 Realtime, Google Tag Assistant and actual delivery remain unverified. |
| SEO and static smoke checks | Zero SEO errors or warnings across 109 content pages. Smoke verified 107 public routes, canonicals and discovery metadata. The existing AdSense script remains on the homepage, and `ads.txt`, verification assets, sitemap and robots.txt remain in the export. |

## Remaining Google and Cloudflare configuration

1. Deploy the consent interface with analytics paused. In AdSense Privacy & Messaging, verify the published European regulations message, the sites and regions it covers, and the analytics Consent Mode option. Confirm the certified CMP is available on direct entry to every public route where Google requires it. The repository currently includes the AdSense verification script on the homepage. Use the account's supported message installation for wider coverage, keeping ads disabled. Verify both regional flows from the corresponding network locations.
2. In Google Tag Manager and the connected Google tag, verify that `GTM-WDMGSKW9` sends iUseDaily events only to `G-3MM2JT8N1H`. The public script referenced both destinations and did not contain the site's custom route event. Review the secondary account configuration and remove the unintended destination from this installation.
3. Publish a GA4 `page_view` tag triggered only by `iusedaily_page_view`, mapping `page_location` and `page_referrer` from the data layer. Disable automatic page views on configuration and browser history changes. Disable site search, form interactions, file downloads, and other automatic interactions that can read URLs or tool actions. The published script includes enhanced-measurement code paths for these features. Account settings and activation conditions need dashboard verification.
4. After validating the published configuration in staging, run the consent-gated build below. Deploy through the existing Cloudflare workflow when authorized. In a clean browser, verify no Google measurement before consent, one request to the intended property after consent, one per client-side path transition, and none after withdrawal. Confirm delivery in Google Tag Assistant and GA4 Realtime. Keep `IUSEDAILY_GTM_MEASUREMENT_READY` unset or false until those account-side issues are resolved.

```sh
NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare --require-analytics
```

Both values are evaluated during the static build. The container ID defaults to `GTM-WDMGSKW9`. Setting a Worker runtime variable alone cannot turn measurement on in an existing static export.

The workspace reflog recorded commits `0f13a32` and `b8833ae` and updates to `origin/main` during implementation. No commit, push or deployment command was run as part of this work. The public site still served the earlier paused interface during verification.
