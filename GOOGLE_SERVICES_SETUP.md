# iUseDaily Google services setup

## Production release

- Google Tag Manager version **4**, named **iUseDaily consent-gated GA4 page views**, is live for `GTM-WDMGSKW9`.
- The automatic Cloudflare Google Tag Gateway connection was detached for `iusedaily.app`. The former endpoint `/wl2y/` returned HTTP 404 after the change.
- Wrangler deployed the consent-gated build to `iusedaily.app` as Cloudflare Worker version `fb1fa743-0b5f-44d1-af11-21ac788c7077`.
- The production Chromium test observed zero GTM or GA4 requests before consent and after a saved rejection. Analytics-only consent loaded GTM exactly once with HTTP 200. Google returned HTTP 204 for one `page_view` to `G-3MM2JT8N1H` on each of `/cookies` and `/privacy`. A query or fragment change and navigation after withdrawal added no hits. No unexpected collector requests or JavaScript errors were observed.
- An independent browser visit to the production About page appeared as one `/about` view in GA4 Realtime. The SEO audit passed with zero warnings or errors. The production smoke script verified 107 public routes and their canonicals before a later check timed out. Follow-up requests confirmed expected statuses for discovery files, branding assets, the PDF worker, and the sampled 404 routes.
- The release did not change AdSense or enable ads.

| Service | iUseDaily ID | Responsibility |
| --- | --- | --- |
| Google Tag Manager | `GTM-WDMGSKW9` | Loads once after analytics consent and routes the site's page-view events. |
| Google Analytics 4 | `G-3MM2JT8N1H` | Receives the page views sent by GTM. |
| Google AdSense | `ca-pub-6182975591756557` | Uses the homepage verification meta tag and matching root `ads.txt` entry. |

The live homepage and Cookie Policy returned a paused analytics build. The live `ads.txt` returned HTTP 200 and matched the configured publisher. The published GTM script returned HTTP 200 and referenced the correct GA4 ID. It lacked the site's two custom event names and still included site-search detection. In a fresh Chromium session on the Cookie Policy, `/wl2y/` and Google's `gtm.js` both loaded before consent. The app queued the consent grant after acceptance, and neither tested state produced a GA4 collection request. The Cloudflare dashboard rule responsible for the injected script could not be inspected.

## Dashboard findings before release

- GTM lists the iUseDaily web stream as the single linked destination. The existing configuration tag now has a consent-gated trigger in the workspace draft. The draft also includes a GA4 `page_view` tag, two custom-event triggers, and two version 2 Data Layer Variables. The draft has not been published.
- GA4 Enhanced Measurement is off for the iUseDaily stream. In GTM, the automatic event switches and user-provided data capabilities were turned off.
- AdSense shows **Review requested** and **Getting ready** for the existing site. Its ads.txt status still says **Not found**. The apex file returned HTTP 200 over HTTP and HTTPS with the matching publisher ID when checked with an AdSense crawler user agent. Google still needs to confirm its crawl. [AdSense crawler troubleshooting](https://support.google.com/adsense/answer/7679060)
- Cloudflare's dashboard requires sign-in. The existing CLI session could read the zone list but the gateway configuration endpoint returned HTTP 403, so automatic injection has not been changed.

## Pre-release verification

| Check | Observed result |
| --- | --- |
| GTM workspace preview | Google Tag Assistant loaded the unpublished container on the local Cloudflare build. Rejecting optional cookies left the GTM loader absent. Analytics-only consent fired the initialization tag once, and Cookie Policy plus a client-side Privacy Policy navigation each fired one page-view tag. Tag Assistant recorded zero console errors. |
| GA4 delivery | Tag Assistant recorded two page views directed to `G-3MM2JT8N1H`. GA4 Realtime showed one view each for `/cookies` and `/privacy`. After withdrawal, the loader was absent and navigating back to Cookie Policy produced no third hit. |
| Live GTM and GA4 | Production returned HTTP 200 with analytics paused. In a fresh browser, `/wl2y/` injected `gtm.js` before consent. No GA4 collection requests were seen before or after acceptance. The preview therefore verifies the draft and property but leaves the production deployment unverified. |
| Live AdSense | The homepage verification meta tag and script both match `ca-pub-6182975591756557`. Google's AdSense JavaScript and the publisher's `ads.txt` returned HTTP 200. The apex file was reachable over HTTP and HTTPS with the AdSense crawler user agent, and robots.txt did not block it. The AdSense dashboard still showed **Getting ready** and **Not found** for ads.txt. Ad delivery could not be verified during review. |

The test used the local site and the intended GA4 property for two synthetic page views. It did not publish the draft, deploy the website, or enable ads.

## Google Tag Manager and Analytics

1. In GA4, choose **Admin → Data streams → iUseDaily** and confirm `G-3MM2JT8N1H`. Turn off Enhanced Measurement and Google tag automatic detection for interactions that can read page URLs or form and download data. Keep user-provided data collection off and review the connected destinations. [Enhanced Measurement settings](https://support.google.com/analytics/answer/9216061) · [Google tag automatic detection settings](https://support.google.com/analytics/answer/12131703)
2. In the web workspace for `GTM-WDMGSKW9`, create version 2 Data Layer Variables for `page_location` and `page_referrer`. Set one Google tag for `G-3MM2JT8N1H` to fire once per page on the **Custom Event** `iusedaily_analytics_ready`. Set `send_page_view` to false and map the two canonical URL variables in its configuration. Remove any overlapping automatic initialization or duplicate page-view tag. [Configure a Google tag in GTM](https://support.google.com/tagmanager/answer/9442095)
3. Add one **Google Analytics: GA4 Event** tag for `G-3MM2JT8N1H` with event name `page_view`. Map both URL fields from the same Data Layer Variables. Trigger it on `iusedaily_page_view`, with once-per-event firing. In Preview, check that the Google tag initialized before the first page-view event and that the event produces one hit per canonical page visit. [Manual GA4 page views](https://developers.google.com/analytics/devguides/collection/ga4/views)
4. Confirm that no Cloudflare rule or Google Tag Gateway setting injects a second container or makes analytics requests before consent. Verify a clean browser session before and after accepting, on a client-side navigation, and after withdrawal. When the published configuration passes these checks, build and deploy through the usual Cloudflare workflow. [Google Tag Gateway on Cloudflare](https://developers.cloudflare.com/google-tag-gateway/)

```sh
NEXT_PUBLIC_GTM_ID=GTM-WDMGSKW9 IUSEDAILY_GTM_MEASUREMENT_READY=true pnpm build:cloudflare --require-analytics
```

The release flag is evaluated at build time. Keep it off while testing the dashboard settings. After an authorized deployment, verify actual delivery in Tag Assistant and GA4 Realtime.

## Google AdSense

In **AdSense → Sites → iusedaily.app**, choose verification by meta tag or `ads.txt`. The local build now includes the official `google-adsense-account` meta tag on the homepage. The existing homepage AdSense script and Google Privacy & Messaging integration were retained. No ad placements were added. Keep the existing Auto ads setting during site review, and verify the site's approval status and its published Privacy & Messaging settings in AdSense. Those account statuses could not be verified from the website. [Add a site to AdSense](https://support.google.com/adsense/answer/12169212)

## Verification scope

The site's GTM controller starts only after applicable analytics consent. The bootstrap sets the GA4 opt-out flag before queuing the denied defaults or hydrating React. The website-side change previously passed lint, TypeScript, all 93 tests, both Cloudflare builds, the static smoke check, and the SEO audit. A production retest remains pending after removing gateway injection and releasing the validated version. No commit, push, deployment, or ad-serving activation was performed during verification.
