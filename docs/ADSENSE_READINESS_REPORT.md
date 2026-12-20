# iUseDaily AdSense readiness audit

## Application review · 20 December 2026

The AdSense Home screenshot shows an account disapproval and a general request to meet the Program policies. The reason-specific notice was unavailable in the connected mailbox. Google lists both account and site issues as possible causes and points publishers to the disapproval email or dashboard for the specific reason. [Google’s account disapproval guide](https://support.google.com/adsense/answer/81904)

- **Live verification.** All 108 URLs in the production sitemap returned HTTP 200 when requested with the Mediapartners-Google user-agent string. The homepage was the only sitemap page with an AdSense loader. Its loader and verification meta tag match the seller ID in the publicly accessible [ads.txt](https://iusedaily.app/ads.txt). The file returned HTTP 200 and `text/plain` over HTTP and HTTPS. The Organizer preview returned 200 and its sample private workspace path returned 404. Check Cloudflare Security Events for verified Google crawler access if AdSense reports a fetch error.
- **Content and navigation.** The public catalog links to working browser tools and their supporting guides. Representative document, spreadsheet and developer workflows have examples and limitations. About, Contact, Privacy, Cookies and Terms are available without signing in. The two product previews are excluded from the sitemap, and the static audit checks their `noindex` metadata. Content quality and policy eligibility remain Google’s decision.
- **Repository changes.** The Privacy Policy now names the technologies Google and other ad vendors may use if ads are enabled and explains optional Analytics processing. The Cloudflare pre-deploy audit checks the homepage verification meta tag and loader, their route scope, and the exported seller record. The seller ID is unchanged and the text file now ends with a newline. [Google Publisher Policies](https://support.google.com/adsense/answer/10502938)
- **Local verification.** `pnpm test` passed all 112 Node tests and the processor audit. The Cloudflare export passed `pnpm seo:audit` with zero errors and warnings across 110 content pages, including the two previews. The local Wrangler smoke test passed for all 108 public routes. A deliberately invalid export confirmed that the audit rejects a missing homepage account tag, an ad script on the 404 page and an incorrect seller record.

Before resubmitting, check the reason in the AdSense email or dashboard and address any account-specific finding there. Confirm that Auto ads is off while reviewing the application and, before serving personalized ads in the EEA, UK or Switzerland, publish a Google-certified CMP and test acceptance, refusal and withdrawal. Run `pnpm build:cloudflare && pnpm seo:audit` to review the local artifact. After releasing the approved revision, recheck the live Privacy Policy and ads.txt before attesting and selecting **Resubmit**. This follow-up made no deployment or account changes. [Google CMP requirements](https://support.google.com/adsense/answer/13554116) · [Google’s ads.txt crawler guide](https://support.google.com/adsense/answer/7679060)

## Initial audit · 5 December 2026

- The repository has 31 tool routes across PDF, image, text, calculators and everyday utilities. Each ships a tool workspace and has separate catalog metadata. Most already have instructions, features and FAQs. Several descriptions overstate preservation, privacy or accuracy. The audit must distinguish CSS and route checks, processor tests and true end-to-end browser flows.
- The homepage has usable search, category filters, a tool directory and FAQs. Categories rely on query parameters. The India page already provides a regional collection. There are no educational article routes or substantive legal pages beyond the short existing privacy page. About and Contact are accessible. Contact has the official email, but lacks copy and issue-reporting guidance.
- Organizer and AI Assistant are labelled as upcoming, but are prominent in navigation and included in the sitemap. The production Organizer workspace is gated. The site already has a helpful 404, canonical URL generation, search verification and Organization, WebSite, collection and WebApplication JSON-LD.
- Production returned one AdSense tag in the initial homepage HTML and HTTP 200 `text/plain` for [ads.txt](https://iusedaily.app/ads.txt), without a redirect. Both identifiers match the supplied publisher ID. The site-wide tag and automatic tracker bootstraps create unnecessary exposure on tool and preview routes. No certified CMP or withdrawal flow was visible in source. GTM dashboard contents and Google Analytics deployment cannot be inferred from the GTM snippet.
- The source loads GTM and Meta Pixel globally and Clarity in production. Tool workspace masking exists for Clarity, but provides no assurance for other tags. PDF.js uses an on-site worker and a dynamic import. QR's fetch targets its generated image URL. Organizer workspace data is local and the production static exporter excludes its routes. Cloudflare and third-party account settings require owner verification.
- Cloudflare already serves extensionless canonical paths. Static build packaging and the configured asset directory are in place. The package deploy script currently selects the standard Next.js build instead of the Cloudflare export.
- Google review depends on original content, accessible navigation and applicable privacy and consent obligations. Dashboard status, account eligibility and approval were unavailable. [AdSense Program policies](https://support.google.com/publisherpolicies/answer/48182) · [Google-certified CMP requirements](https://support.google.com/adsense/answer/13554116)

## Corrections implemented

- **Homepage, directory and About.** Kept the search, cards, design system and category filters. Added audience-specific use cases, practical workflows, the browser-processing explanation, a guide selection, and a compact roadmap. The initial All Tools HTML now contains the tool directory and heading. Search query and category filters continue to work after hydration. About explains the platform, current catalog, mission, accessibility approach and support contact. Removed an unsupported audience-size claim.
- **Tool content.** Added a distinct worked example and limitations to every tool, with relevant guide links. Kept existing processors and controls. Corrected PDF merge preservation claims, described the actual object-stream compression behavior, qualified PDF and password processing, and replaced outdated GST rate claims with guidance to check the applicable rate. Added health, finance and tax limitations alongside the relevant tools.
- **Categories and guides.** Added five indexable category directories and 12 statically generated guides. Articles include categories, a featured listing, anchored contents, dates, reading time, breadcrumbs, related tools and related articles. Reviewed tool steps against source and generated behavior. Verified examples against CBIC guidance, the implemented EMI formula, format documentation and NIST password guidance where relevant. The application-photo guide links to Kerala PSC instructions and labels its practice dimensions as an example. No unfinished articles are publicly linked or indexed. The first-edition date records article preparation for this release.
- **Legal and support.** Expanded Privacy Policy and added Terms and Conditions, Cookie Policy and Disclaimer. Linked them from the footer. Added clipboard copy, a status announcement and safe issue-reporting guidance to the existing Contact layout. The Cloudflare export fixes the support inbox to `app.iusedaily@gmail.com`.
- **Navigation and accessibility.** Added completed content to the main menu and the shared footer. Moved future products into the roadmap. Added accessible labels to previously unnamed controls and raised contrast in badges, helper text and results. Organizer and AI Assistant source and preview URLs remain available. Both previews emit `noindex, follow` and are outside the sitemap.
- **Static delivery and performance.** Fixed the package deploy command to build the Cloudflare export. Kept extensionless canonical URLs, the verification-file redirect and static 404 behavior. Added Cloudflare `Referrer-Policy` and `X-Content-Type-Options` rules without introducing CSP. The two losslessly encoded WebP logos total 175,278 bytes, down from 456,603 bytes for the two PNG originals. The originals remain available for sharing and compatibility. Removed unused global monospace font preloading and automatic third-party analytics requests. Disabled eager prefetch for grid and related-tool cards so browsing the directory does not pull in the processors for every visible card. Retained on-demand PDF.js loading and checked its worker MIME type.
- **Dependency security.** Moved the shadcn CLI to development dependencies and selected patched `cross-spawn`, `minimatch` and `ws` versions. Verified frozen installation and local Wrangler execution with the packaged binaries. The final full-lockfile `pnpm audit` reported no known vulnerabilities. This audit does not establish the absence of undisclosed dependency issues.

## AdSense, privacy and Cloudflare

| Item | Observed status |
| --- | --- |
| Publisher | The configured publisher ID is `ca-pub-6182975591756557`. The authorized-seller record uses `pub-6182975591756557`. Confirm account ownership in AdSense. |
| Live baseline | The production homepage had one matching tag in initial HTML. The live `/ads.txt` returned HTTP 200 and `text/plain` without redirection. This was the existing deployment. |
| Exported verification | The local Cloudflare export contains one async AdSense verification script on the homepage and the exact `ads.txt` record. Tool pages, preview pages and the 404 omit the script. A browser check confirmed that homepage-to-tools navigation starts a new document. |
| Ad placement | No ad units, slot IDs or automated ad placement code were added. Auto ads is an AdSense account setting and remains an owner check. The homepage verification tag can contact Google. |
| Analytics | The release pauses the prior GTM, Meta Pixel and Clarity bootstraps, including Meta’s no-script beacon. GTM-container tags and deployed GA status could only be checked in the owners’ dashboards. Tool QA observed zero third-party requests during the representative flows. |
| Consent | There is no live CMP or withdrawal control in this export. Configure Google Privacy & Messaging or another certified CMP before enabling applicable ad serving. Validate acceptance, refusal and withdrawal and avoid loading analytics or session recording on tool workspaces when it could expose sensitive values. |
| Cloudflare | Wrangler locally served the build, the ads record, the PDF worker, metadata and not-found routes. The existing live deployment returned HTTP 200 for five sampled paths with each of four crawler user-agent strings. User-agent checks cannot authenticate real verified crawlers. Zone-level Bot Fight Mode, WAF, Access, verified bot handling, country restrictions and Rocket Loader require private dashboard access. |
| Data and legal | Confirm the operator’s legal identity or required public contact details, retention practices, applicable rights and international transfer disclosures, child privacy obligations, and when the revised policy becomes effective on the live site. The repository does not establish those facts. |

[Google Publisher Policies](https://support.google.com/publisherpolicies/answer/48182) · [Google-certified CMP requirements](https://support.google.com/adsense/answer/13554116) · [Google Privacy & Messaging](https://support.google.com/adsense/answer/10961068) · [Cloudflare static asset routing](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) · [Cloudflare static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)

## Technical SEO and release checks

- The Cloudflare build pins canonicals and sitemap URLs to `https://iusedaily.app`. Verified 59 indexable routes with HTTP 200, one canonical URL, distinct titles and descriptions, one heading in the initial main content, Open Graph URL, Twitter card and no unintended noindex tag. The 59 routes comprise six primary pages, four legal pages, five category pages, the existing India collection, 31 tools and 12 articles.
- Checked JSON-LD parsing, regional metadata and collection links, tool breadcrumbs and publisher identity. Article pages add Article and BreadcrumbList markup. No ratings or reviews were added. The previews, gated workspaces and errors are excluded from the sitemap. Article entries carry their editorial dates. Other routes omit unverified modification dates.
- Parsed generated HTML to check internal destination files and in-page anchor IDs, including links that browsers can follow without JavaScript. Existing external profile links and service-provider accounts were not authenticated or modified. Google’s live crawler access and indexation remain account checks.
- The production build emitted `out/ads.txt`, `out/robots.txt`, `out/sitemap.xml`, tool and content routes, and the fallback page. Local smoke checks covered the PDF worker version and the search verification routing. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)

## Owner launch checklist

1. Send a test message to the official support mailbox from an account you control and confirm it arrives and can be answered.
2. Review the policies with the responsible operator or adviser. Confirm the operator details and site’s actual retention, transfer and contact practices. Update the effective date if the production rollout date changes.
3. In AdSense, open **Privacy & messaging** and set up the European regulations message for iusedaily.app for the EEA, UK and Switzerland. Select the relevant vendors and choices, publish when configured and check the entry point for changing or withdrawing consent.
4. Keep optional analytics paused until its configuration is reviewed. Audit GTM tags and any Google Analytics, Meta and Clarity account settings. Use a CMP that controls the tags you actually enable. Verify denied consent, accepted consent and withdrawal in browser network inspection. Keep file names, tool text, QR contents and calculator or password values out of events and recordings.
5. In Cloudflare, check Security Events for real Googlebot, Mediapartners-Google, AdsBot-Google and Bingbot logs. Review verified-bot access, Bot Fight Mode, WAF and rate-limit rules, challenge actions, country restrictions, Cloudflare Access, Rocket Loader and redirect rules. Use scoped corrections where a verified crawler is challenged.
6. Deploy the reviewed version by running `pnpm build:cloudflare && pnpm exec wrangler deploy`. This audit used local Wrangler only.
7. Fetch [production ads.txt](https://iusedaily.app/ads.txt) after deployment. Confirm status 200, `text/plain`, the exact record and no redirect.
8. View source for [the production homepage](https://iusedaily.app/) and confirm one verification tag and the expected publisher ID. Confirm AdSense **Sites** shows the correct domain and verification state. Check that Auto ads remains off.
9. In Search Console, resubmit [sitemap.xml](https://iusedaily.app/sitemap.xml) if needed and verify successful parsing.
10. Use URL Inspection on the homepage, an article and a tool. Check the selected canonical, indexing eligibility and any crawl or rendering errors. Inspect a preview to confirm its intended noindex status.
11. Request AdSense review after resolving the dashboard and privacy checks. Confirm owner eligibility in AdSense. [Google’s site review workflow](https://support.google.com/adsense/answer/12169212)
12. After approval and consent validation, configure real slot IDs and audit placements for accidental clicks, spacing and layout shift. Keep placements away from uploads, downloads and tool controls, and off preview and error pages.

## Accessibility and performance measurements

- Ran axe WCAG A/AA rules on the 31 tool pages, the All Tools directory and the India collection at a desktop viewport. The final scan reported no violations in those default states. A separate scan of eight representative pages in desktop light mode and mobile dark mode also reported no violations. Keyboard checks covered initial tab focus on all 31 tools in Chromium and the mobile menu’s Enter and Escape behavior. These automated results cover the tested states.
- Measured one cold local Chromium load per route and profile. The mobile profile used 150 ms simulated latency, 1.6 Mbps download and 4× CPU slowdown. The desktop profile was unthrottled. External requests were blocked, including the homepage verification script. JavaScript totals are encoded body sizes observed in the initial measurement window.

| Route | Desktop LCP | Desktop CLS | Desktop JS | Mobile LCP | Mobile CLS | Mobile JS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Homepage | 76 ms | 0 | 147 KiB | 804 ms | 0.0038 | 147 KiB |
| All Tools | 88 ms | 0 | 165 KiB | 1,716 ms | 0.0011 | 157 KiB |
| Compress PDF | 72 ms | 0 | 354 KiB | 804 ms | 0 | 342 KiB |

Before tool-card prefetch was disabled, the same desktop directory sample transferred 442 KiB of JavaScript in the measurement window. The measurements are local snapshots. Production percentile LCP, INP and CLS require field data, and the test did not benchmark peak processing memory.

## Functional testing

`pnpm test` passed 40 existing processor audit assertions and 33 Node tests. Browser QA used generated two-page PDFs, a generated 160 × 120 PNG, invented text and passwords, and sparse invalid files. The table records representative successful workflows, including checks of downloaded file contents for merge, rotate and protection. Browser network interception recorded attempted third-party requests. It was used for observation as well as to prevent test traffic from contacting vendors.

**Mobile** means the tested page fit a 360-pixel viewport without horizontal overflow. Desktop checks used 1280 pixels. **Local** means zero attempted third-party requests from the tested tool route and workflow. Static route and layout checks cover every tool. They do not claim full screen-reader coverage, every device configuration, worst-case memory behavior, every browser file decoder, or every optional control.

| Tool | Functional status | Content quality | Mobile | Privacy | Test result and remaining limits |
| --- | --- | --- | --- | --- | --- |
| Merge PDF | Passed | Example and limits | Fit | Local | Combined two files and verified four output pages. Interactive forms, links and tagged PDF preservation remain file-specific. |
| Split PDF | Passed | Example and limits | Fit | Local | Split a document into individual pages and downloaded a PDF. Other range and selection modes have narrower processor coverage. |
| Compress PDF | Passed | Example and limits | Fit | Local | Downloaded an optimized PDF. Existing test covers Basic metadata. Size savings and form behavior vary with the file. |
| Rotate PDF | Passed | Example and limits | Fit | Local | Verified the downloaded PDF includes a changed page rotation. Mixed-orientation selections remain a broader regression case. |
| PDF to Image | Passed | Example and limits | Fit | Local | Rendered and downloaded a PNG using the local PDF worker. Very high-resolution and long-document memory behavior remains device-specific. |
| Image to PDF | Passed | Example and limits | Fit | Local | Created a PDF from a generated PNG. Large batches and uncommon color profiles remain device-specific. |
| PDF to Text | Passed | Example and limits | Fit | Local | Extracted known PDF text. Scanned PDFs require a separate OCR workflow. |
| Protect PDF | Passed | Example and limits | Fit | Local | Downloaded a result with a PDF encryption dictionary. Reader compatibility and every permission combination remain outside the browser test. |
| Compress Image | Passed | Example and limits | Fit | Local | Downloaded a compressed PNG. Actual reduction and lossy encoder behavior depend on input and format. |
| Resize Image | Passed | Example and limits | Fit | Local | Downloaded PNG from a test image. Device-specific maximum canvas size is a separate constraint. |
| Crop Image | Passed | Example and limits | Fit | Local | Downloaded a crop. Full touch-gesture and assistive-technology testing remains open. |
| Convert Image | Passed | Example and limits | Fit | Local | Converted PNG to WebP and downloaded it. Decoder support varies by browser and source type. |
| Rotate Image | Passed | Example and limits | Fit | Local | Downloaded transformed PNG. Multiple-angle and multi-file combinations need broader coverage. |
| Image to Base64 | Passed | Example and limits | Fit | Local | Downloaded text from a PNG conversion. SVG and animated-image inputs merit their own fixture tests. |
| Word Counter | Passed | Example and limits | Fit | Local | Counted three words and cleared the input. Other language tokenization can differ from editors. |
| Character Counter | Passed | Example and limits | Fit | Local | Exercised mixed text with an emoji. Platform-specific grapheme and byte counts vary. |
| Case Converter | Passed | Example and limits | Fit | Local | Verified exact uppercase output. Locale- and acronym-specific results should be reviewed by the user. |
| Remove Duplicates | Passed | Example and limits | Fit | Local | Verified that duplicate lines were removed while preserving order. Advanced matching modes have separate processor coverage. |
| Text Compare | Passed | Example and limits | Fit | Local | Compared changed lines and downloaded a patch. Very large inputs were outside the browser fixture. |
| Lorem Ipsum Generator | Passed | Example and limits | Fit | Local | Regenerated placeholder text and checked that output was populated. All mode and separator combinations were outside the browser fixture. |
| Percentage Calculator | Passed | Example and limits | Fit | Local | Verified 25% of 240 equals 60. Checked that empty input withheld the copyable result. |
| Age Calculator | Passed | Example and limits | Fit | Local | Verified 26 years and six months from specified dates. Checked empty date handling. |
| BMI Calculator | Passed | Example and limits | Fit | Local | Verified that 81 kg and 180 cm yield 25.0. Rejected zero height. |
| Discount Calculator | Passed | Example and limits | Fit | Local | Verified a 15% discount on 200 yields 170. Checked empty input handling. |
| GST Calculator | Passed | Example and limits | Fit | Local | Verified that adding a selected 18% to ₹2,000 gives ₹2,360. Checked empty input handling. |
| Loan EMI Calculator | Passed | Example and limits | Fit | Local | Verified the rounded ₹10,662 example, downloaded the schedule CSV and checked empty input handling. |
| Date Difference Calculator | Passed | Example and limits | Fit | Local | Verified a seven-day elapsed interval and checked empty input handling. |
| QR Code Generator | Passed | Example and limits | Fit | Local | Changed a destination and downloaded SVG. Physical printing and scan distance were outside the test. |
| Password Generator | Passed | Example and limits | Fit | Local | Changed requested length, regenerated and checked the result display. Existing processor tests cover length and character pools. |
| Time Converter | Passed | Example and limits | Fit | Local | Set a meeting date and time, and verified the result control. Existing tests assert DST gaps and ambiguities. |
| Password Strength Checker | Passed | Example and limits | Fit | Local | Checked synthetic input and cleared it. The reported score is a heuristic. |

All 14 file-based routes rejected a file one byte over the displayed size limit (10, 25 or 50 MiB), before processing. Most were also exercised with an unsupported extension and a corrupt file after a fresh navigation. Chromium and Playwright WebKit completed the representative functional paths on all 31 tools. WebKit’s initial Tab behavior varied in the harness. Firefox’s downloaded headless build could not launch in this macOS session, even after retrying with a resolved path, because it could not initialize the sandboxed profile. Full manual keyboard and screen-reader testing and performance on physical devices remain open.

## Files changed

- **Created** `ADSENSE_READINESS_REPORT.md`; category and guide pages under `app/(marketing)/categories/` and `app/(marketing)/guides/`; Cookie Policy, Terms and Disclaimer pages; `app/(marketing)/contact/copy-email.tsx`; shared legal and public link components; `app/components/tool-detail/tool-editorial.tsx`; `app/config/public-routes.ts`, `app/config/guides.ts`, `app/config/category-content.ts`, `app/config/tool-editorial.ts`; `public/_headers`; and two lossless WebP logo assets.
- **Modified** the root layout, global theme tokens, public navigation, site and tool catalog configuration, homepage, About, Contact, Privacy Policy and preview pages, shared footer, header and logo, tool directory and shared components, tool layouts and targeted page copy and input labels, SEO helpers, robots, sitemap, package configuration, lockfile, static build, smoke checks, ESLint generated-file exclusions and deployment README.
- **Dependencies** No application package was added. The existing shadcn CLI was moved to development dependencies and affected transitive versions were patched. Chrome, WebKit, Firefox and axe were used through temporary tooling outside the package manifest.
- **Configuration decisions** Keep the existing AdSense homepage verification and ads.txt record. Use a separate document when crossing into or out of the homepage so the tag does not carry across a client-side route transition. Keep all site-managed ad placements and optional trackers off in this export.

## Readiness status

| Classification | Item |
| --- | --- |
| Completed | Static build, public content, verification tag and ads.txt continuity, legal draft routes, SEO checks, representative tool QA and corrected deployment workflow. |
| Critical blocker for ad activation | Confirm Auto ads is off during review. Publish and test a certified CMP and consent withdrawal before applicable ad serving. Verify tag behavior and privacy disclosures against the selected vendors. |
| High-priority improvement | Confirm the operator’s legal details and actual provider retention practices before publishing the legal pages. Complete physical-device and assistive-technology QA for file and calculator workflows. |
| Recommended improvement | Expand document and browser fixtures, including interactive PDFs, very large valid batches and Firefox. Collect field LCP, INP and CLS after deployment. |
| Manual verification required | Mailbox, private AdSense and analytics settings, Cloudflare verified crawler access, live assets and metadata after deployment, Search Console and the AdSense review decision. |

No production deployment or AdSense submission was made.
