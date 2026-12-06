# Business & Data Tools Expansion — Consolidated Report

Date: 2026-12-06 · Branch: `main` · Not deployed, not pushed.

## Summary

All three tools and both categories already existed at the start of this pass (commits `a07f463`–`44b93b5`). This pass audited them against the specification, fixed one production bug, filled the functional gaps, expanded the category and legal content, added independent barcode decoding tests, and verified everything against the Cloudflare static export in Chrome. Per-tool detail is in `DATA_CLEANER_IMPLEMENTATION_REPORT.md`, `BUSINESS_DOCUMENT_GENERATOR_REPORT.md` and `BARCODE_LABEL_STUDIO_REPORT.md`. The phase checklist is in `BUSINESS_DATA_TOOLS_IMPLEMENTATION_PLAN.md`.

While this pass was in progress, part of the work was committed by the repository owner (`017392a`, `857b75f`). The remaining changes are uncommitted in the working tree.

## Counts (computed from the registry)

| | Before expansion (`14b4eae`) | Now |
| --- | --- | --- |
| Tools | 33 | 36 |
| Categories (excluding "all") | 5 | 7 |
| Sitemap URLs | 61 | 66 (verified in `out/sitemap.xml`) |

Homepage and category counts are derived from `tools.length` and the registry, not hard-coded.

## New public routes

- `/categories/data`
- `/categories/business`
- `/tools/data/excel-csv-cleaner`
- `/tools/business/document-generator`
- `/tools/business/barcode-label-studio`

Each was exported, returned HTTP 200 from the local static server, has exactly one H1, a unique title, a canonical URL on `https://iusedaily.app`, Open Graph tags, and BreadcrumbList structured data. Tool pages also have WebApplication data; category pages have CollectionPage and ItemList data.

## Notable fix

PDF generation in both business tools failed whenever text contained Devanagari (`regeneratorRuntime is not defined` from `@pdf-lib/fontkit`'s Indic shaper). This was fixed by loading `regenerator-runtime` inside the lazy PDF chunk, and verified in Node and in Chrome.

## Files changed in this pass

Modified: `app/tools/data/excel-csv-cleaner/page.tsx`, `app/tools/business/document-generator/page.tsx`, `app/tools/business/barcode-label-studio/page.tsx`, `app/components/tools/business/table-importer.tsx`, `src/components/tools/processors/tabular/cleaner.ts`, `src/components/tools/processors/business/{document.ts,document-pdf.ts,pdf.ts,barcode.ts}`, `app/config/expansion-categories.ts`, `app/(marketing)/{privacy,cookies,disclaimer}/page.tsx`, `app/components/layout/legal-page.tsx` (policy date 5 → 6 December 2026, shared by all legal pages), `scripts/business-data-tools.test.mjs`, `package.json`, `pnpm-lock.yaml`.

Created: `src/components/tools/processors/business/regenerator-runtime.d.ts` and the five Markdown reports and plan.

## Dependency changes

| Package | Version | License | Type | Purpose |
| --- | --- | --- | --- | --- |
| `regenerator-runtime` | 0.14.1 | MIT | runtime (lazy PDF chunk only) | Required by fontkit's Indic shaping |
| `@zxing/library` | 0.21.3 | MIT | devDependency | Independent barcode decoding in tests; not bundled |

Existing dependencies used by the tools: SheetJS CE `xlsx` 0.20.3 (Apache-2.0, CDN tarball), `jsbarcode` 3.12.3 (MIT), `qrcode` 1.5.4 (MIT), `pdf-lib` 1.17.1 (MIT), `@pdf-lib/fontkit` 1.1.1 (MIT), `jszip` 3.10.2 (MIT or GPL-3.0, used under MIT), `pdfjs-dist` (Apache-2.0), `zod` (MIT). Fonts: Noto Sans and Noto Sans Devanagari, SIL OFL 1.1.

## Test and build results

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass, no warnings |
| `tsc --noEmit` | Pass |
| `pnpm test` | QA audit 40/40. Node tests 60/60 (56 at baseline, +4 new) |
| `pnpm build:cloudflare` | Pass (static export to `out/`) |
| Browser (Chrome 1440 px, static export served locally) | 28/28: 18 functional checks across the three tools plus 10 layout/theme checks |
| Viewports 320/390/768/1024/1440, light and dark | 7 pages: HTTP 200, one H1, no horizontal page overflow, `dark` class applied in dark mode |
| Console errors and uncaught exceptions during the run | None |

## Performance

Initial JavaScript referenced by each exported page (uncompressed, baseline build vs. final build):

| Page | Before | After |
| --- | --- | --- |
| `/` | 570.1 KiB | 570.2 KiB |
| `/categories/data`, `/categories/business` | 570.1 KiB | 570.2 KiB |
| `/tools/data/excel-csv-cleaner` | 793.9 KiB | 800.2 KiB |
| `/tools/business/document-generator` | 790.3 KiB | 790.6 KiB |
| `/tools/business/barcode-label-studio` | 816.6 KiB | 820.6 KiB |
| `/tools/pdf/merge` | 674.0 KiB | 674.1 KiB |

SheetJS (469 KiB chunk), fontkit and pdf-lib (714 KiB), JsBarcode (62 KiB) and `regenerator-runtime` (6.5 KiB) are in separate chunks. No exported HTML page references them; they load only through dynamic imports when a tool needs them. ZXing appears in no output file.

## Privacy and security findings

- During the tool runs, no requests left `localhost` except Chrome's built-in PDF viewer, which renders the full-screen preview iframe locally. Spreadsheet, document and label data were not transmitted. Fonts are loaded from the same origin.
- The homepage requests Google AdSense resources as before. This is the existing verification tag, unchanged by this work.
- Local storage is written only through explicit save actions (cleaning presets, label presets, company profile, document drafts). The privacy and cookie policies now describe this, including that browser storage is not encrypted by iUseDaily.
- Existing protections confirmed: XLSX archive validation (CRC, entry limits, macro/ActiveX/external link/DTD rejection), no formula evaluation, CSV formula-injection prefixing, regex worker timeout, XML escaping in SVG, flat sanitized ZIP filenames, object URLs revoked, workers terminated after each job.

## SEO changes

Data and Business category pages now have 6 and 7 use cases, 4 steps and 5 FAQs each, covering the target audiences in the brief. Tool titles, descriptions and H1s match the specification. There are no ratings, reviews, usage statistics or compliance claims.

## AdSense verification status

Unchanged and verified in the built output: publisher `ca-pub-6182975591756557` in the homepage tag only; `out/ads.txt` = `google.com, pub-6182975591756557, DIRECT, f08c47fec0942fa0`; no ad slots or AdSense scripts on new pages; no changes to robots, the consent configuration, environment flags or the root layout. The consent popup issue was not investigated and is **not** confirmed resolved. These changes do not guarantee AdSense approval.

## Static export readiness

`pnpm build:cloudflare` completes and produces all routes, `sitemap.xml`, `robots.txt`, `ads.txt` and `_headers`. Ready for manual deployment after review.

## Outstanding and not verified

- Physical label printing and scanning with real hardware.
- Real mobile devices and Safari or Firefox. Responsive layout was checked in desktop Chrome at emulated widths only.
- Screen-reader testing with a real assistive technology. Labels, roles and status regions were reviewed in code only.
- Timing near the 10,000-row and 5 MiB limits on low-end devices.
- Live production behaviour on Cloudflare: local static serving was used, not `wrangler`.

## Deployment instructions (manual)

```bash
pnpm install
pnpm lint && pnpm test
pnpm build:cloudflare
# review out/, then deploy when ready:
pnpm exec wrangler deploy
```
