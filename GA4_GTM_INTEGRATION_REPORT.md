# iUseDaily GA4 and Google Tag Manager integration

## What was confirmed

The live homepage, Cookie Policy, and PDF Compressor returned HTTP 200. Their initial HTML contained neither `GTM-WDMGSKW9` nor `G-3MM2JT8N1H`. All three referenced a compiled JavaScript chunk containing the GTM ID. On the live Cookie Policy page, a fresh browser made its first GTM request only after opting in. That request was intercepted for testing. The absent IDs in the HTML came from consent-gated client rendering. They were not evidence of a missing container or a missing Cloudflare environment variable.

The existing public layout loaded a custom `next/script` bootstrap only after hydration and a local-storage grant. It hardcoded the GTM ID, set consent defaults, and inserted the external script. It had no app-owned event for client navigation. The root layout contained site metadata and the theme provider, with no standalone GA4 script. The only consent preference used by the application was `iusedaily.analytics-consent`; no GTM environment variable or repository-level CMP integration was present.

The published GTM script returned HTTP 200 and referenced GA4 destination `G-3MM2JT8N1H`. It included the enhanced site-search, form-interaction and file-download configurations with parameter collection, and history-based page views enabled. It did not reference the new custom event described below. These findings are from the published script, not an authenticated account review. The interval with no recorded GA4 data remains unexplained at the property level. Tag Assistant and GA4 Realtime were not used to verify delivery.

## Corrected implementation

- The root App Router layout passes the build-time GTM ID and the registered public paths to a single controller. The page list includes the 107 indexable routes and the two public previews. Private Organizer routes and error documents do not load the container.
- The controller lazy-loads the official `@next/third-parties/google` `GoogleTagManager` component only after the readiness check and browser opt-in. Its consent queue receives denied defaults for analytics and advertising before the container executes. Only analytics storage changes to granted. Withdrawal reloads the document and reloads other tabs with an active container.
- The site emits `iusedaily_page_view` once per canonical pathname transition, including the first opted-in view and back navigation. Query-only changes, hash changes, and repeated renders emit no extra event. The event carries a canonical production `page_location` and the preceding canonical `page_referrer` (empty on entry). The application does not read form fields, uploads, filenames, download URLs, passwords, JWTs, document contents or spreadsheets for analytics. GTM must map the custom event to GA4 `page_view` for delivery.
- The source adds no standalone Google Analytics tag and sends no new ad requests. Existing verification, consent storage and tool routes are retained. The initial HTML carries the public ID as configuration without preloading a GTM script or iframe. [Next.js Tag Manager integration](https://nextjs.org/docs/app/guides/third-party-libraries#google-tag-manager) · [Google basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic)

## Build environment

| Variable | Value and behavior |
| --- | --- |
| `NEXT_PUBLIC_GTM_ID` | `GTM-WDMGSKW9`. The same ID is the default when the variable is unset. A malformed container ID fails the build. |
| `IUSEDAILY_GTM_MEASUREMENT_READY` | Defaults to paused. Set exactly `true` at build time after verifying the published settings below. Even an existing opt-in cannot load the container in a paused build. |
| GA4 measurement ID | `G-3MM2JT8N1H` belongs to the Google tag and event tag in GTM. It is not an application environment variable. |

`scripts/build-static.mjs` forwards the process environment and copies the supported Next.js env files, including `.env.production`, into the static build staging directory. Set the variables in the Cloudflare build job or release terminal before building. Setting Worker runtime variables after the export cannot change its HTML or client bundles.

## Manual GTM and GA4 configuration before release

1. In GA4, open **Admin → Data streams** and confirm the web stream ID is `G-3MM2JT8N1H`. Disable Enhanced Measurement for this page-view-only setup, including history-based page views, Site Search, Form Interactions, File Downloads and outbound click collection. Site Search can read the tool directory’s query string, form events can include their destination and identifiers, and download events can include a filename or URL. These settings are separate from the initial automatic page view. [Enhanced measurement settings](https://support.google.com/analytics/answer/9216061?hl=en) · [Google guidance on avoiding PII](https://support.google.com/analytics/answer/6366371?hl=en)
2. In GTM container `GTM-WDMGSKW9`, verify one Google tag for `G-3MM2JT8N1H` initializes before the custom event. Set `send_page_view` to `false` in its configuration. Remove redundant GA4 configuration tags, History Change page-view triggers, and any All Pages triggers that send a second page view.
3. Create data layer variables for `page_location` and `page_referrer`. Create a GA4 Event tag with event name `page_view` and the same measurement ID. Trigger it only on the Custom Event `iusedaily_page_view`. Map the two fields from those variables. Check that an empty entry referrer does not fall back to an unsanitized browser referrer. Review custom HTML, form/link triggers, user-provided data collection, and any raw Page URL/Referrer variables. Keep the container’s advertising features inactive and honor `analytics_storage` on the GA tags. [Google SPA guidance for GTM](https://developers.google.com/analytics/devguides/collection/ga4/measure-spa-gtm) · [Automatic and manual page views](https://developers.google.com/analytics/devguides/collection/ga4/views)
4. Preview the updated container in Tag Assistant on an explicitly enabled test build. Verify no GTM request before consent, four denied defaults, analytics-only permission after opt-in, and exactly one GTM GA4 event tag firing on initial entry, each path change, and each return to a previous route. Query/filter/hash-only changes should yield zero new page views. Test synthetic search text and a synthetic filename. Inspect network request parameters for the clean location and referrer, and check that neither synthetic value is sent. [Consent verification in Tag Assistant](https://developers.google.com/tag-platform/security/guides/consent-debugging)
5. Publish the verified GTM version when approved. Confirm the GA4 event and destination in **Realtime** and, where applicable, DebugView. Include a test with a fresh browser, a saved consent preference and consent withdrawal. Only then report successful collection.

## Verification

| Check | Result |
| --- | --- |
| Lint, TypeScript and existing tests | Passed, including 40 QA checks and 93 automated tests. |
| Cloudflare static builds | Built once with the actual GTM ID and readiness enabled for testing, and once with the default paused configuration. |
| Generated HTML and JS | All 109 content pages contain the GTM ID as configuration. No initial GTM script, iframe or preload was found. The lazy JS bundle contains the official GTM loader and page event. No standalone GA4 measurement ID was found in application HTML or JS. Locally gzipping the homepage export added 891 bytes compared with the live HTML. |
| Consent and network | Chrome with network interception verified default blocking, the Google Arguments-object consent commands preceding container initialization, and analytics-only opt-in. Withdrawal stopped requests in both tabs. |
| SPA navigation | One initial event, one on a client-side transition and one when returning to the earlier route. Query and fragment changes emitted none. Synthetic values were absent from the page events. |
| Paused build | A saved grant still could not load GTM. |
| SEO and integrations | Static SEO audit and the 107-route Cloudflare smoke test passed. The build retained ads.txt, Google and Bing verification, IndexNow key, sitemap and robots.txt. |
| Account-level delivery | Pending Tag Assistant and GA4 Realtime verification. Browser tests intercepted GTM and did not send GA4 hits. |

## Modified files

- `app/layout.tsx` and `app/config/analytics.ts` for root installation and build configuration.
- `app/components/layout/analytics-consent.tsx`, `analytics-tag-manager.tsx`, `google-measurement.tsx` and `public-layout.tsx` for consent, lazy initialization and SPA measurement.
- `app/(marketing)/cookies/page.tsx` and `app/(marketing)/privacy/page.tsx` for the existing preference UI and disclosure.
- `package.json` and `pnpm-lock.yaml` for `@next/third-parties` pinned to match Next.js 16.4.6.
- `GA4_GTM_INTEGRATION_REPORT.md` for evidence and deployment handoff.

## Deployment instructions

After publishing and verifying the account settings, set `NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9` and `IUSEDAILY_GTM_MEASUREMENT_READY=true` in the build environment. Run `pnpm build:cloudflare` and `pnpm seo:audit`, then use the existing approved Cloudflare deployment workflow. Test Tag Assistant and GA4 Realtime on the production URL after it is released. To pause collection in this integration, rebuild without the readiness setting and release the paused export.

This work did not commit, push, deploy, publish GTM changes, or activate advertisements.
