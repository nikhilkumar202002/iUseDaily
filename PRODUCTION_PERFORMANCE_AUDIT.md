# iUseDaily production mobile performance audit

Measured on 5 December 2026 against [the deployed homepage](https://iusedaily.app/). Browser tests originated from this workstation and reached Cloudflare edge suffix `CNN`. The original PageSpeed Insights mobile score of 73 is user-supplied.

## Findings

- **The latest export is live.** The homepage returned to the command-line request and all 20 referenced or discovery resources matched the decoded bytes of the local `out/` export. Chrome used the current one-file stylesheet, current JavaScript and the new responsive logo and favicon. There was no stale-bundle evidence.
- **The standard production audit was fast from this location.** Five fresh mobile Lighthouse runs against the live URL scored 99–100. Median FCP and LCP were both **1.18 s**. Under a more constrained network model, the same deployed site scored a median **75**, with **4.25 s** FCP and LCP. This shows how the document-to-stylesheet path can become slow under different delivery conditions. It does not establish the network settings or cause of the original PSI run.
- **Third-party transfer is material.** The median production run carried **281 KiB** of Google advertising and related requests and **10.7 KiB** of Cloudflare Insights requests. Blocking Google advertising requests in the audit browser reduced median blocking time, with little change in LCP on the standard profile. Blocking Insights did not improve the observed score or LCP.
- **No application or dashboard change was justified.** The site served matching optimized files, working cache directives and compressed responses. The experiments did not identify a first-party regression or a third-party integration change that would reliably resolve the reported score. The AdSense integration and all production settings were left in place.

## Production deployment, hashes and cache

The command-line HTML response was 146,551 bytes when decoded. Its SHA-256 was `911b53dedab74a2a0505b375855841084de242e0333cfdce489951153a6b1c83`, matching `out/index.html`. A browser-like request also showed a Cloudflare-injected Insights tag. That response variant referenced the same application files.

The paths below are relative to `https://iusedaily.app`. The SHA-256 column shows the shared first 12 hex characters. A complete digest comparison was used for each resource. Transfer body sizes exclude response headers. The gzip probe used curl’s compressed request, with already compressed formats served without additional content encoding.

| Production resource | Decoded bytes, live and export | Wire bytes | SHA-256 prefix |
| --- | ---: | ---: | --- |
| `/_next/static/chunks/0b629d86-e0d246870756330c.js` | 203,726 | 64,052 | `610b50573158` |
| `/_next/static/chunks/4572-d476de350927cf4e.js` | 7,667 | 3,247 | `72a1ba6f94a9` |
| `/_next/static/chunks/9050-06bf83729ed77717.js` | 242,743 | 67,282 | `cec97b883cce` |
| `/_next/static/chunks/9419-3c7edf8305ee588d.js` | 8,120 | 3,405 | `a06f25088db6` |
| `/_next/static/chunks/app/(marketing)/layout-78c379e06e1a5ff6.js` | 5,968 | 2,179 | `5fe5ce7c7014` |
| `/_next/static/chunks/app/(marketing)/page-5814e188e2983984.js` | 2,974 | 1,509 | `a4ce59a46a35` |
| `/_next/static/chunks/app/layout-b5feb1c34a240c22.js` | 4,161 | 1,809 | `1f093ea13674` |
| `/_next/static/chunks/main-app-6fd80274748c3f56.js` | 527 | 233 | `9b420415eefb` |
| `/_next/static/chunks/polyfills-42372ed130431b0a.js` | 112,594 | 39,401 | `0973c1d64c88` |
| `/_next/static/chunks/webpack-9b9da880926c6787.js` | 3,555 | 1,850 | `b6bba6777651` |
| `/_next/static/css/bdcccbc96a5f2c07.css` | 47,757 | 9,209 | `11cd8fec89df` |
| `/_next/static/media/22a5144ee8d83bca-s.p.woff2` | 29,288 | 29,288 | `9b6f5ff45b27` |
| `/_next/static/media/brand-dark-small.21b2f2a9.webp` | 16,014 | 16,014 | `e41e45e3ab27` |
| `/_next/static/media/brand-dark.7904df9d.webp` | 31,706 | 31,706 | `1957b25e156a` |
| `/_next/static/media/brand-light-small.6ac1da1f.webp` | 16,292 | 16,292 | `b1a71371df8d` |
| `/_next/static/media/brand-light.94e82e23.webp` | 31,752 | 31,752 | `e83e79898b79` |
| `/favicon-small.png` | 8,208 | 8,208 | `8788f0cec98c` |
| `/ads.txt` | 58 | 78 | `b8b1cbdb6c6d` |
| `/robots.txt` | 89 | 99 | `6b1de35ffd57` |
| `/sitemap.xml` | 4,461 | 669 | `a84b6541e62d` |

- Hashed resources returned `Cache-Control: public, max-age=31536000, immutable`. The HTML, unversioned favicon, ads.txt, robots.txt and sitemap retained `public, max-age=0, must-revalidate`. The HTML, stylesheet, font, current small logo variants and modern JavaScript returned edge hits at the sampled location. A few separately probed less-used assets missed the edge cache, including the legacy `nomodule` chunk, which modern Chrome did not request. These observations describe one edge and do not establish cache warmth at every location. [Cloudflare static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)
- Explicit identity, gzip, Brotli and Zstandard probes returned the requested encoding when available. Chrome negotiated Zstandard on the sampled browser navigations. The command-line responses below were edge hits. A conditional request for the live stylesheet also returned HTTP 304. No compression fault was observed. [Cloudflare compression negotiation](https://developers.cloudflare.com/rules/compression-rules/)

| Resource | Identity | gzip | Brotli | Zstandard |
| --- | ---: | ---: | ---: | ---: |
| Homepage HTML | 146,551 B | 19,015 B | 15,989 B | 17,185 B |
| Homepage stylesheet | 47,757 B | 9,209 B | 9,367 B | 9,808 B |
| JavaScript chunk `9050-06bf83729ed77717.js` | 242,743 B | 67,282 B | 65,008 B | 66,781 B |

## Render blocking and logo selection

Lighthouse identified the accent text inside `h1#home-title` as the LCP element. The headline is in the initial HTML. The measured first-party render path was the HTML document followed by [the single stylesheet](https://iusedaily.app/_next/static/css/bdcccbc96a5f2c07.css). Lighthouse flagged that stylesheet as the only render-blocking resource and estimated a median 176 ms opportunity in the default profile. The font preload began in parallel. Since the headline is text, there is no LCP image fetch to reprioritize.

In the first recorded trace, relative to navigation start, the document completed at about 95 ms, the CSS finished at 127 ms, and [the Geist preload](https://iusedaily.app/_next/static/media/22a5144ee8d83bca-s.p.woff2) finished at 133 ms. The raw trace and the simulated Lighthouse metric are different views of the same navigation. The style sheet was discovered as the document arrived, so there was no measured late-discovery problem that warranted an extra preload or inlining a second copy of the CSS. [Lighthouse throttling and raw traces](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md) · [LCP resource discovery](https://web.dev/articles/optimize-lcp/)

Four live Chromium checks inspected the visible header image’s `currentSrc`. The logo rendered at 148 CSS pixels on every mobile sample.

| Mobile viewport and pixel ratio | Light currentSrc | Dark currentSrc |
| --- | --- | --- |
| 412 px, 1.75 DPR | `brand-light-small.6ac1da1f.webp`, 352 px, 16,292 B | `brand-dark-small.21b2f2a9.webp`, 352 px, 16,014 B |
| 390 px, 3 DPR | `brand-light.94e82e23.webp`, 600 px, 31,752 B | `brand-dark.7904df9d.webp`, 600 px, 31,706 B |

The larger variant is expected when a 148 CSS-pixel logo needs about 444 source pixels. None of the checks selected the previous 1200-pixel logo.

## JavaScript by resource

Lighthouse’s unused-JavaScript findings capture code that was not exercised in a short, idle navigation. The figures are median estimated transfer sizes or savings from five runs. They do not demonstrate that code can be safely removed from the application or its dependencies.

| Resource | Owner | Median transfer | Estimated unused |
| --- | --- | ---: | ---: |
| [Adsense loader](https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6182975591756557) | Google | 55.9 KiB | 30.0 KiB |
| [Google-managed ads implementation](https://pagead2.googlesyndication.com/pagead/managed/js/adsense/m202612010401/show_ads_impl_fy2021.js) | Google | 168.1 KiB | 122.9 KiB |
| [Chunk 0b629d86](https://iusedaily.app/_next/static/chunks/0b629d86-e0d246870756330c.js) | First party, framework bundle | 64.2 KiB | 27.9 KiB |
| [Chunk 9050](https://iusedaily.app/_next/static/chunks/9050-06bf83729ed77717.js) | First party, framework bundle | 65.3 KiB | 23.3 KiB |

The first-party framework bundles handle React and Next.js runtime behavior, including interactive controls and navigation. No eager PDF or image processing library appeared in the homepage’s measured script list. The retained legacy `nomodule` file was referenced in HTML and absent from the modern browser’s network trace. Removing framework code on the basis of an idle coverage sample would risk working interactions.

### AdSense and Cloudflare Insights

- The async AdSense verification tag was present once with publisher `ca-pub-6182975591756557`, and [ads.txt](https://iusedaily.app/ads.txt) returned 200 with the expected record. The loader can fetch Google-managed implementation scripts and traffic-quality dependencies, including requests to `ep1.adtrafficquality.google` and `ep2.adtrafficquality.google`. Versions varied between runs. Total observed Google ad-related transfer had a median of 280.7 KiB. The managed implementation showed about 133 ms median attribution in the Lighthouse JavaScript boot-up audit. The homepage painted before that implementation script completed in the first raw trace. Throttled and unthrottled timings are kept separate.
- Chrome received a Cloudflare-injected [Insights beacon](https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092). It was delivered as a module script, which runs with deferred execution semantics. The beacon transferred 10,478 bytes consistently in the Lighthouse runs and had approximately 3 ms median main-thread attribution in the third-party audit. Browser instrumentation observed a request to the site’s `/cdn-cgi/rum` endpoint in a sampled navigation. Lighthouse included the beacon in a dependency-tree branch, while the render-blocking audit identified only the stylesheet. The application export contains no beacon tag. [Cloudflare Web Analytics beacon and endpoint](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/)
- Blocking AdSense or Insights in the diagnostic browser was a measurement intervention only. No publisher verification, consent, advertising, or analytics configuration was modified.

## Mobile results and diagnostic before-and-after

All new timings below came from the deployed production URL. Chrome 158.0.8127.108 and Lighthouse 13.7.0 used fresh navigations, a mobile emulation profile and simulated network and CPU throttling. The default profile used 150 ms simulated RTT, 1,638.4 Kbps and 4× CPU slowdown. Asset cache headers describe Cloudflare edge caching, which is independent of the fresh browser profiles.

| Test condition | Runs | Scores | Median performance | Median FCP | Median LCP | Median Speed Index | Median TBT | Median CLS |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Production, default mobile profile | 5 | 100, 100, 100, 100, 99 | **100** | 1.18 s | 1.18 s | 1.44 s | 17 ms | 0 |
| Production, Google ad requests blocked in test browser | 3 | 100, 100, 100 | 100 | 1.15 s | 1.15 s | 1.15 s | 4.5 ms | 0 |
| Production, Insights requests blocked in test browser | 3 | 99, 99, 99 | 99 | 1.69 s | 1.69 s | 1.90 s | 4 ms | 0 |
| Production, 420 ms RTT and 520 Kbps | 3 | 89, 88, 89 | 89 | 3.00 s | 3.00 s | 3.00 s | 2.5 ms | 0 |
| Production, 600 ms RTT and 360 Kbps | 3 | 75, 75, 76 | **75** | **4.25 s** | **4.25 s** | 4.25 s | 3 ms | 0 |

Blocking Google advertising lowered median total transfer for the default profile from about 539 KiB to 258 KiB and reduced TBT from 17 ms to 4.5 ms. Median LCP changed by about 29 ms. The Insights group removed its roughly 10.7 KiB of traffic, but did not show a paint-time benefit. These are small diagnostic samples with variable third-party responses. The higher LCP in the Insights-blocked group does not establish that the beacon speeds up the page.

The slower-network experiments kept the application and integrations intact. The constrained profile approaches the 4.2 s paint timings in the earlier supplied PSI sample but does not reproduce the supplied 5.5 s Speed Index or 40 ms TBT. It shows that delayed first paint can drive a score close to 73 even when processing and layout-shift metrics are healthy. The original PSI run’s actual bottleneck remains unconfirmed.

Accessibility and SEO scored 100 in all five standard production runs. Best Practices was 77 in these Chrome runs, which flagged third-party cookies and inspector issues. The supplied PSI Best Practices score was 100. The differing audit outcomes are another reason to keep the two test environments separate.

## Why these runs differ from PageSpeed Insights

- The previous local optimization report used Wrangler on loopback. These Lighthouse runs used the live production URL from one workstation and edge path. PSI runs in Google infrastructure, where the runner’s CPU, destination edge, network route, Lighthouse version and third-party responses may differ. The Chrome UX Report field section is a separate historical dataset. [PageSpeed Insights lab and field methodology](https://developers.google.com/speed/docs/insights/v5/about) · [Lighthouse variability](https://github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md)
- A fresh PageSpeed Insights API call returned **HTTP 429** for quota exhaustion. A separate public PSI web UI attempt reported that it could not resolve the URL, and returned no lab result. Live HTTPS requests succeeded from the audit environment, and both Google Public DNS and Cloudflare DNS returned A and AAAA answers. This does not diagnose the hosted error or prove the original run had a DNS problem.
- The long FCP/LCP with low TBT and stable layout is consistent with a delayed render path under unfavorable delivery conditions. The constrained test is evidence of that sensitivity. A saved PSI report with its timestamp, final URL, runner environment, LCP phases and waterfall would establish whether the original run was dominated by document TTFB, CSS delivery, font timing or another dependency.

## Recommended fixes and release decision

1. **Keep the deployed asset and cache setup.** The byte and header checks found no stale build, wrong logo, failed compression or missing immutable cache policy. Do not purge global caches or change security rules based on the reported score alone.
2. **Use the original hosted trace to target the cause.** If Google continues reporting a resolution problem, compare its test timestamps with DNS monitoring and Cloudflare request and security events for the actual service and host. If PSI reports high document TTFB, locate the affected region and edge before changing browser cache policy. If the waterfall shows the stylesheet discovered late or transferred slowly, test a scoped critical-CSS or delivery change against that profile and verify visual and accessibility behavior before release.
3. **Keep AdSense verification.** The Google dependency graph is the largest transfer cost. The controlled results do not support changing verification to fix LCP. Review its observed overhead when ad delivery or consent settings change, with account behavior confirmed separately.
4. **Treat Insights as an observability decision.** The injected beacon was measured and does not have an established first-paint impact in this audit. Confirm the dashboard’s intended analytics configuration and disclosure independently of the PSI score. The tests did not justify disabling it.
5. **Monitor the 90+ target using comparable runs.** Use the same canonical URL and record each hosted runner’s environment. Compare the median of several runs and watch field LCP, INP and CLS when available. The default live profile exceeded 90 in every run, while the constrained profiles demonstrate that performance depends on delivery conditions.

Only this report was changed. No application changes, publisher or consent changes, Cloudflare changes, or deployments were made.
