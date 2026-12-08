# iUseDaily Google services setup

| Service | iUseDaily ID | Responsibility |
| --- | --- | --- |
| Google Tag Manager | `GTM-WDMGSKW9` | Loads once after analytics consent and routes the site's page-view events. |
| Google Analytics 4 | `G-3MM2JT8N1H` | Receives the page views sent by GTM. |
| Google AdSense | `ca-pub-6182975591756557` | Uses the homepage verification meta tag and matching root `ads.txt` entry. |

The live homepage and Cookie Policy returned a paused analytics build. The live `ads.txt` returned HTTP 200 and matched the configured publisher. The published GTM script returned HTTP 200 and referenced the correct GA4 ID. It lacked the site's two custom event names and still included site-search detection. In a fresh Chromium session on the Cookie Policy, `/wl2y/` and Google's `gtm.js` both loaded before consent. The app queued the consent grant after acceptance, and neither tested state produced a GA4 collection request. The Cloudflare dashboard rule responsible for the injected script could not be inspected.

## Dashboard progress

- GTM lists the iUseDaily web stream as the single linked destination. The existing configuration tag now has a consent-gated trigger in the workspace draft. The draft also includes a GA4 `page_view` tag, two custom-event triggers, and two version 2 Data Layer Variables. The draft has not been published.
- GA4 Enhanced Measurement is off for the iUseDaily stream. In GTM, the automatic event switches and user-provided data capabilities were turned off.
- AdSense shows **Review requested** and **Getting ready** for the existing site. Its ads.txt status still says **Not found**. The apex file returned HTTP 200 over HTTP and HTTPS with the matching publisher ID when checked with an AdSense crawler user agent. Google still needs to confirm its crawl. [AdSense crawler troubleshooting](https://support.google.com/adsense/answer/7679060)
- Cloudflare's dashboard requires sign-in. The existing CLI session could read the zone list but the gateway configuration endpoint returned HTTP 403, so automatic injection has not been changed.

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

The site's GTM controller starts only after applicable analytics consent. The bootstrap sets the GA4 opt-out flag before queuing the denied defaults or hydrating React. The website-side change previously passed lint, TypeScript, all 93 tests, both Cloudflare builds, the static smoke check, and the SEO audit. Simulated-container tests verified consent and sanitized page views. The published container previously attempted one automatic initial view to the current GA4 ID and ignored the tested client navigation. The GTM draft and the new GA4 settings still need an end-to-end preview before release. No commit, push, deployment, or ad-serving activation was performed.
