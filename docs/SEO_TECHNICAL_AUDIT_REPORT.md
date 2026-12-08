# iUseDaily technical SEO audit

8 December 2026. The audit compares the previous local export with a fresh Cloudflare build. It uses the actual exported HTML, not component source strings.

| Metric | Before | After |
| --- | ---: | ---: |
| Public content pages | 109 | 109 |
| Canonical sitemap URLs | 107 | 107 |
| Image elements on content pages | 438 | 438 |
| Missing image alt attributes | 0 | 0 |
| Missing, empty or duplicate H1s | 0 | 0 |
| Missing titles or descriptions | 0 | 0 |
| Duplicate page-title or description groups | 0 | 0 |
| Missing or invalid canonicals | 0 | 0 |
| Broken internal links or missing anchor targets | 0 | 0 |
| Unreachable indexable pages | 0 | 0 |
| JSON-LD blocks | 198 | 198 |
| Invalid JSON-LD blocks | 0 | 0 |
| Accidental noindex directives | 0 | 0 |

The initial Bing scan reported 118 pages, zero errors, 117 pages with missing alt and two with multiple H1s. Earlier work fixed the Age Calculator and Date Difference Calculator’s duplicate headings. The missing-alt count was not independently reproduced on the live sitemap URLs. The new export continues to supply one H1 per content page and explicit alt attributes. User-generated previews use descriptive or decorative alt according to their role. See [the initial technical repair report](../TECHNICAL_SEO_FIX_REPORT.md).

## Technical changes

- The audit parses HTML and XML, compares sitemap membership with the typed public-route registry, checks robots sitemap declarations and noindex directives, validates JSON-LD syntax and iUseDaily URLs, and traces followable canonical links from the homepage. It writes `build/seo-audit.json` by default and prints severities in the terminal. Use `pnpm seo:audit out --json /path/to/report.json` for another output location.
- The JSON-LD graph keeps current schema types. Six priority WebApplication entries gain role-appropriate audiences and feature lists from the typed tool metadata. Seven revised articles expose the same modification date in HTML, Article markup and the sitemap. There are no ratings or rich-result eligibility assertions. [Schema.org WebApplication](https://schema.org/WebApplication) · [Audience](https://schema.org/audience)
- Sitemap membership and URL structure are unchanged. Seven guide `lastmod` dates reflect verified content changes. The Organizer and AI preview pages retain noindex. The public robots policy and Cloudflare security, headers and 404 handling are unchanged.
- Image Compressor uses a keyboard-focusable result preview button, a connected quality label, a named numeric target input and properly nested result headings. The thumbnail is decorative in the named preview button. Existing responsive designs and dark theme classes remain in use.

## Local performance and accessibility

Lighthouse 13.7.0 measured one mobile-emulated navigation per page through local Wrangler. The home test blocked the external AdSense request in the diagnostic browser. These runs measure the local export rather than CDN latency or actual users. No comparable field INP was available. Lighthouse scores cover the tested document state and are not a full manual accessibility conformance audit.

| Route | Performance | Accessibility | FCP | LCP | TBT | CLS | JavaScript | CSS | Images | Fonts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 100 | 100 | 0.9 s | 0.9 s | 0 ms | 0 | 148 KiB | 10 KiB | 16 KiB | 29 KiB |
| Image Compressor | 100 | 100 | 1.2 s | 1.2 s | 10 ms | 0 | 206 KiB | 26 KiB | 16 KiB | 29 KiB |

Sizes are rounded browser transfer bytes. The measured font was Geist Sans. Hashed assets retain immutable caching and no new client-side SEO libraries were introduced. The prior live production report measured median 1.18 s FCP/LCP and 17 ms TBT on its default mobile profile, with slower results under constrained network settings. It also measured third-party Google transfer and a Cloudflare-injected Insights beacon. Keep that production history separate from the local lab results. [Production performance audit](PRODUCTION_PERFORMANCE_AUDIT.md)

The final build passed a mobile Chrome check for light and dark navigation, the 50 KB compression preset, a synthetic JPG upload, Enter/Escape result preview and JPG download. All 107 public canonical routes passed the static smoke test. Other tools were covered by route and processor tests, with end-to-end interactions sampled for the changed workflow.

The About, Contact, Privacy, Terms, Cookies and Disclaimer pages were reviewed. The privacy policy describes local processing, browser storage for explicitly saved data, site requests and the Markdown remote-image exception. Analytics, AdSense verification, ads.txt, all verification files and account-side consent are unchanged. Dashboard consent and ad-review status require account access to verify. The crawler and browser verification in this round did not change those services.
