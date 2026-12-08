# iUseDaily analytics debug report

## Verified findings

- **Production used a separate loader.** A clean Chromium session on the Cookie Policy received HTTP 200 and `data-analytics-mode="paused"`. Chrome recorded `https://iusedaily.app/wl2y/` initiating a request to `/gtm.js?id=GTM-WDMGSKW9&gtg_health=1` on Google before the visitor opted in. The first-party path serves Google JavaScript and is absent from the repository. This is consistent with Cloudflare Google Tag Gateway injection. The exact dashboard setting could not be inspected. [Cloudflare Google Tag Gateway documentation](https://developers.cloudflare.com/google-tag-gateway/)
- **The production queue granted consent without configuring a destination or emitting a page view.** In the reproduced session, the app's paused flag kept its own initializer off. The injected runtime was visible, and the queue showed the denied defaults and the later analytics grant. It contained no `config` command or site page-view event. Chrome observed zero measurement requests before and after opt-in, including checks for first-party collection URLs. This reproduces the conditions that can yield a deferred-hits warning. The prior Tag Assistant session was unavailable. [Google tag configuration documentation](https://developers.google.com/tag-platform/gtagjs/configure)
- **The old app flow had a separate route-tracking gap.** With the release flag enabled locally, the app configured the container alias and emitted `iusedaily_page_view` as a data-layer object. The published payload did not contain that event. The actual script attempted an automatic initial view but did not provide the expected mapping for the app's route events. The updated app sends an explicit event through the existing tag runtime.
- **The secondary destination was removed.** HTTP 200 responses for the public container, upgraded Google loader and GA4 destination scripts referenced only `G-3MM2JT8N1H` among GA4 measurement IDs. The removed ID, `G-VTPJSE5TQS`, was absent from the application source and the public scripts sampled. Historical reports can still mention it.
- **Enhanced Measurement is an active privacy blocker.** On the consent-gated static build, Google's actual published runtime attempted a separate `view_search_results` request with the synthetic query value in its payload. It also generated an automatic scroll event. The app-generated page views contained clean canonical paths. The browser intercepted all test measurement requests before delivery.
- **Script blocking did not explain the reproduced failure.** The main Google scripts returned HTTP 200. Chromium ran without extensions. The tested production response showed no CSP header, and Chromium recorded no CSP violations or console errors during the successful local test. The production assets were served by Cloudflare. The dashboard's cache rules and private GTM settings were unavailable for inspection.

## Architecture and change list

The root layout loads an inline `beforeInteractive` bootstrap, preserving an existing `window.dataLayer` and queuing four denied default consent values. The cookie preference store restores the browser's saved choice. The existing Privacy & Messaging bridge owns analytics consent in managed sessions. The consent controller queues any analytics update independently of the release flag. The app does not grant advertising consent.

| File | Inspection or change |
| --- | --- |
| `app/layout.tsx` | Inspected the root initialization order and passed the GA4 destination to the consent-gated controller. |
| `app/config/analytics.ts` | Declared `G-3MM2JT8N1H` as the single app destination. Kept `NEXT_PUBLIC_GTM_ID` and the build-time `IUSEDAILY_GTM_MEASUREMENT_READY` gate. |
| `app/components/layout/analytics-bootstrap.tsx` | Kept a single account-supplied `/gtag/js?id=GTM-WDMGSKW9` loader. Suppressed the automatic initial page view before initialization, configured the explicit GA4 destination once, and added a guard for an already-running or already-requested copy of the configured container. |
| `app/components/layout/analytics-tag-manager.tsx` | Passed the destination to the existing lazy-loaded measurement component. Preserved public route and consent gating and reload on withdrawal. The working tree already contained the consent-handler fix when this audit began. |
| `app/components/layout/google-measurement.tsx` | Replaced the unhandled custom event with a `page_view` command addressed to the verified destination. Retained path deduplication and canonical page location and referrer. No standalone GA4 script was added. |
| `analytics-consent.tsx`, `cookie-consent.tsx`, `google-privacy-messaging.ts`, `scripts/build-static.mjs`, `wrangler.jsonc`, and `public/_headers` | Inspected the preferences, CMP bridge, build flag, Cloudflare configuration and response header rules. The consent interface, AdSense verification, ads.txt and advertising settings were preserved. |

## Browser and build verification

| Scenario | Result |
| --- | --- |
| Production, fresh and after analytics grant | Gateway began loading before consent. The app build was paused. The grant was queued and no GA4 collection request was observed. |
| Generated, consent-gated static build using current Google code | Before consent and after rejection, zero app tag and measurement requests. Analytics-only approval loaded the tag once and attempted one `page_view` for Cookies. A Next.js client navigation to Privacy attempted one more. A query and fragment change added no page view. Reload restored consent and attempted one fresh Privacy view. All three page views targeted `G-3MM2JT8N1H` with clean URLs. |
| Withdrawal, duplicate loader, and managed consent | Chromium observed no additional collection after withdrawal and no app loader or commands when a separate runtime was already present. The browser fixture also covered cross-tab withdrawal, saved consent, and a simulated certified CMP. Live certified CMP settings were unavailable. |
| Measurement transport | Google served the real runtime with HTTP 200. The browser issued actual GA4 collect attempts, which the test intercepted and answered locally with HTTP 204. Google-side acceptance, Tag Assistant Hits Sent and GA4 Realtime were not verified. |
| Checks | Lint, TypeScript, all 93 tests, default `pnpm build:cloudflare`, and the consent-gated diagnostic build passed. Static SEO audit reported zero errors and warnings across 109 pages. |

## Dashboard changes and deployment

1. Disable the automatic Google Tag Gateway script injection for `iusedaily.app` in Cloudflare or in the Google gateway setup. Check for the first-party path `/wl2y/` and any matching snippet or tag rule. Confirm that a fresh browser makes no Google tag or measurement request before consent. The in-app duplicate guard prevents a second initialization. It cannot prevent a script inserted upstream from the Next.js build.
2. In GTM and the GA4 web stream, keep only `G-3MM2JT8N1H` as the destination. Disable automatic page views and Enhanced Measurement for this stream, including browser history, site search, downloads, forms, scroll and outbound clicks. Remove any GTM page-view tag or trigger that would send a second view alongside the explicit event. Keep the certified CMP and denied advertising settings. [Google tag setup in Tag Manager](https://support.google.com/tagmanager/answer/9442095)
3. Keep the default build paused while making these account changes. After confirming the corrected settings in a preview or staging environment, build with the release flag and deploy through the existing Cloudflare workflow when authorized.

   ```sh
   NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare --require-analytics
   ```

4. Retest a clean production session for rejection, analytics-only consent, reload, direct entry and client-side navigation, and withdrawal. Verify one page view per navigation in Tag Assistant and GA4 Realtime. Check that requests contain no tool data or query strings and that no collector receives the synthetic URL search marker. These checks require the corrected dashboard configuration and a deployed build.

No commit, push or deployment was performed.
