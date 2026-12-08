# iUseDaily SEO baseline audit

## Baseline for 8 December 2026

Recorded before changing application code for this round. The working tree had the five title edits from the preceding request and the supplied keyword exports. There was no separate CLAUDE.md in the repository. Reviewed AGENTS.md and the bundled Next.js static export and metadata guides.

| Inventory | Count |
| --- | ---: |
| Production-ready public tools in the registry | 64 |
| Category landing pages | 8 |
| Published guides | 23 |
| Indexable canonical URLs | 107 |
| Static content pages including the two product previews | 109 |
| Exported HTML files including error and verification documents | 112 |
| Image elements on content pages | 438 |
| Internal link destinations counted per source route | 3,622 |

The catalog contains 8 PDF, 8 image, 6 text, 7 calculator, 4 everyday, 1 data, 2 business and 28 developer tools. The category index, India collection and Developer Toolkit provide additional discovery routes. The previous two H1 errors and the current export’s alt attributes were checked with the existing audit. It returned zero errors and warnings. The historic Bing count of 117 pages with missing alt attributes did not reproduce against the then-live sitemap. See [the previous technical report](../TECHNICAL_SEO_FIX_REPORT.md).

- The typed catalog, developer registry, category content and guide records already feed metadata, navigation, breadcrumbs and related resources. Shared editorial content is present on all published tools. The homepage already uses the live registry count.
- The production sitemap is generated from the route registry. Organizer and AI previews declare noindex and stay out of it. Nonpublic Organizer workspace routes are excluded from Cloudflare's static export. Earlier audit fixtures cover the Google verification exception and error documents.
- All canonicals and the production sitemap use the HTTPS origin. Cloudflare provides clean URLs, a static 404, immutable hashed assets and the configured response headers. Workspace authentication and hosting security were left outside this SEO pass.
- The home export includes the AdSense verification script; the repository also carries ads.txt, Search Console and Bing verification, and the existing IndexNow key. The reported 107 accepted URLs came from the user's earlier batch. No automated IndexNow submission workflow was present.
- No optional analytics or session recording tags were found in the application source. A prior production trace observed a Cloudflare-injected Insights beacon. The presence of that beacon is independent of application-level event tracking. AdSense approval and dashboard consent state were unavailable for verification.
- Existing tool and guide pages already address most requested long tails. The gaps for this round are evidence-backed prioritization, more precise workflow copy and contextual links, an auditable link graph and JSON-LD report, and a safe deployment delta workflow.
- The [previous production performance report](PRODUCTION_PERFORMANCE_AUDIT.md) provides lab results with FCP, LCP, CLS and TBT. That evidence is historical. No real-user INP data was supplied.

## Historical baseline archived from 6 December 2026

Audit date: 2026-12-06. Recorded **before** any SEO changes in this round.
Sources: the repository at commit `1f3963b` (working tree clean), a fresh static export (`out/`), an automated crawl of that export, local Lighthouse 13 lab runs and read-only requests to https://iusedaily.app.

No Search Console, Google Analytics or keyword-tool data was available. Nothing below is based on rankings, impressions or traffic.

## 1. Inventory (actual)

| Item | Count | Source |
| --- | --- | --- |
| Tools in the registry | 64 | `app/config/tools.ts` |
| PDF tools | 8 | |
| Image tools | 9 | |
| Text tools | 6 | |
| Calculator tools | 7 | |
| Other tools | 4 | |
| Data tools | 1 | |
| Business tools | 2 | |
| Developer tools | 28 | (developer tools also appear in the Developer Toolkit at `/tools/developer/toolkit`) |
| Categories (excluding "All") | 8 | `categories` |
| Guides | 12 | `app/config/guides.ts` |
| Indexable URLs (sitemap) | 96 | `app/config/public-routes.ts` → `app/sitemap.ts` |
| HTML files in the export | 101 | the 96 above, plus `/404`, `/_not-found`, two `noindex` previews (`/organizer`, `/ai-assistant`) and the Google verification file |

Breakdown of the 96 indexable URLs:

| Group | URLs |
| --- | --- |
| Main pages: home, `/tools`, `/categories`, `/guides`, `/about`, `/contact` | 6 |
| Legal pages | 4 |
| Category pages | 8 |
| `/tools/india` | 1 |
| `/tools/developer/toolkit` | 1 |
| Tool pages | 64 |
| Guides | 12 |

**Production comparison:** the live sitemap also lists 96 URLs, the home page title matches, the toolkit returns 200 and ads.txt matches. The deployed build is the same as the repository.

## 2. What is already working well

The crawl of the export found:

- **Titles and descriptions:** 0 duplicates, 0 missing.
- **Headings:** every indexable page has exactly one `<h1>` in `<main>`.
- **Canonicals:** every canonical is absolute and on `https://iusedaily.app`. There are no localhost or staging references.
- **Social metadata:** every page has `og:url`, `og:image` and a `twitter:card`. `metadataBase` is set.
- **Sitemap:** matches the indexable route list exactly (96/96), with no extra or missing URLs. `lastmod` is set only for guides (12), using real publication dates rather than build time.
- **robots.txt:** `Allow: /`, `Disallow: /organizer/` and a correct sitemap URL. Previews carry `noindex, follow`. No critical assets are blocked.
- **Links:** no broken internal links.
- **Structured data:**

  | Page type | Markup |
  | --- | --- |
  | Home | Organization + WebSite |
  | Tool pages | WebApplication + BreadcrumbList |
  | Category pages and `/tools` | CollectionPage + BreadcrumbList |
  | Guides | Article + BreadcrumbList |

  There are no ratings, reviews, prices or SearchAction markup.
- **Internal linking:** tool pages automatically link matching guides, category pages link related guides and the other categories, and guides link their tools and related guides.
- **AdSense:** the verification script appears on `/` only. ads.txt is correct and served as `text/plain`.
- **Errors and redirects:** a missing page returns a real 404. A trailing slash redirects to the canonical URL.
- **Caching:** `/_next/static/*` is served `immutable` for one year. HTML is served with `max-age=0, must-revalidate`.

## 3. Issues found

| # | Severity | Issue | Evidence |
| --- | --- | --- | --- |
| 1 | High | **26 original tools have generic titles** built from a fallback: "Merge PDF – Free Online Tool", "Image Compressor – Free Online Tool" and so on. The titles carry no task or format keywords and are nearly identical in structure. | `catalogMetadata` falls back to `${name} – Free Online Tool` when `tool.seo` is missing |
| 2 | High | **26 meta descriptions are 28–46 characters long**, too thin to earn a click. Examples: "Reduce PDF file size with ease.", "Calculate your body mass index." | crawl: description-length check |
| 3 | High | **The developer guide is out of date.** "Essential Free Online Tools for Software Developers" predates the 28 developer tools. It links Text Compare and Lorem Ipsum but no JSON, JWT, regex or formatter tool. | `guides.ts` |
| 4 | Medium | **Home page metadata and copy lag behind the product.** The title and description mention only PDF, image and "productivity". The audience card for developers describes "small text fixtures". The business, data and developer categories are not reflected. | `site.title`, `site.description`, `audiences` |
| 5 | Medium | **Target file size is not reported in Image Compressor.** "Target max size (KB)" is best effort (five quality steps plus a library pass), but the result never says whether the target was met. A guide or a "compress to 50 KB" page would overclaim. | `compress-image.ts` |
| 6 | Medium | **No guides for the newer capabilities:** JSON, JWT, TypeScript, background removal, the data cleaner, quotation and barcode generation, product images. These are the categories with the most specific search intents. | `guides.ts` |
| 7 | Medium | **25 titles exceed about 60 characters** including the " \| iUseDaily" suffix (developer tools and guides), and are likely to be truncated in results. | crawl: title-length check |
| 8 | Low | **Five descriptions are over 160 characters:** the toolkit and four developer tools. | crawl |
| 9 | Low | **`/about` has a repeated brand name in its title:** "About iUseDaily \| iUseDaily". | crawl |
| 10 | Low | **`/guides` and `/categories` have no structured data.** Both are lists and could carry CollectionPage markup. | crawl: structured data |
| 11 | Low | **The `/guides` title "Educational Guides" is generic,** and the featured guide is hard-coded by array index (`guides[2]`). | `guides/page.tsx` |
| 12 | Low | **Some tools have few internal links.** For example, PDF to Text, Background Remover and Date Difference each have 3 inbound links from other pages. | crawl: inbound link count |
| 13 | Low (a11y) | **Image Compressor accessibility.** Lighthouse reports `heading-order` and `label-content-name-mismatch`. The Data Cleaner has `label-content-name-mismatch`. | Lighthouse |
| 14 | Infra (manual) | **`http://iusedaily.app/` returns 200 over plain HTTP** instead of redirecting to HTTPS. Canonicals point to HTTPS, so search engines should consolidate, but the redirect is best practice. | `curl -I http://iusedaily.app/` |
| 15 | Infra (manual) | **`workers_dev: true` also serves the site on a `*.workers.dev` host.** Canonical tags point to production, so duplicate indexing is unlikely, but the host is unnecessary. | `wrangler.jsonc` |
| 16 | Info | **Trailing-slash URLs redirect with a 307 (temporary).** This is Cloudflare `auto-trailing-slash` behaviour and is acceptable because canonicals and internal links never use trailing slashes. | `curl -I` |
| 17 | Info | **No analytics are installed** (no GA, GTM or Cloudflare beacon in the HTML). Search Console is verified through a meta tag and an HTML file. AdSense consent (Funding Choices) is not configured in code. | HTML inspection |

## 4. Images

The site uses almost no raster images. There are two brand logos (WebP, with `alt` text). Category illustrations are inline SVG marked decorative. Tool previews are user-generated blob URLs. There are no hero photos to optimise, so image SEO work is limited to keeping the logo alt text accurate.

## 5. Lab performance baseline

Local Lighthouse 13 (mobile emulation, simulated throttling) against the static export, served by a simple local server **without compression or a CDN**. These are lab numbers, not production or real-user data. The JS column is uncompressed bytes. The home page figure includes the external AdSense script.

| Page | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS | JS |
|---|---|---|---|---|---|---|---|---|---|
| / | 98 | 100 | 77¹ | 100 | 1.7 s | 1.7 s | 0 ms | 0 | 735 KB |
| /categories/pdf | 98 | 100 | 100 | 100 | 1.8 s | 1.8 s | 0 ms | 0 | 558 KB |
| /tools/image/compress | 97 | 98 | 100 | 100 | 2.1 s | 2.1 s | 0 ms | 0 | 652 KB |
| /tools/business/document-generator | 95 | 100 | 100 | 100 | 2.4 s | 2.4 s | 0 ms | 0 | 784 KB |
| /tools/data/excel-csv-cleaner | 97 | 100 | 100 | 100 | 2.1 s | 2.1 s | 0 ms | 0 | 765 KB |
| /tools/developer/toolkit | 95 | 100 | 100 | 100 | 2.4 s | 2.4 s | 20 ms | 0 | 1007 KB |

¹ The home page best-practices score is lowered by third-party cookies and inspector issues from the AdSense script. This is expected while verification is in place, and it is intentionally left unchanged.

Conclusion: lab performance is not the bottleneck. The highest-impact work is on-page metadata, honest capability reporting (issue 5) and content for specific intents (issues 3 and 6).
