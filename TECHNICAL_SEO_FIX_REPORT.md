# iUseDaily technical SEO fix report

Reviewed on 8 December 2026.

## Original Bing Site Scan

| Finding | Reported result |
| --- | ---: |
| Pages scanned | 118 |
| Errors | 0 |
| Pages with missing image alt attributes | 117 |
| Pages with multiple H1 headings | 2 |

## Root causes and affected pages

| Finding | Affected pages | Evidence and fix |
| --- | --- | --- |
| Duplicate H1 | `/tools/calculators/age` and `/tools/calculators/date-difference` | Each calculator rendered the full tool layout in both its Suspense fallback and its resolved content. Next.js serialized the resolved layout into a hidden streaming container, so both layouts contributed an H1 to the exported HTML. The calculators now use the same loading layout when prerendered and initialize their controls from the visitor’s local date after hydration. Each state has one H1. Secondary calculator headings use appropriate levels and retain their styling. |
| Shared brand artwork | The header and footer across all 109 exported content pages | The baseline export and the 107 live sitemap URLs already emitted explicit `alt=""` on both theme variants in the header and footer. Both links already had the accessible name “iUseDaily home.” The shared artwork is the common image pattern across the scanned routes. Bing’s reported count of 117 missing attributes could not be reproduced from served HTML. Both header and footer variants now use `alt="iUseDaily"`, and their links retain the destination name. The about-page artwork keeps its brand label. Decorative organizer artwork keeps empty alt text inside its named link. |
| Interactive previews and generated markup | Image Base64, Compress, Convert, Crop, Resize, Rotate, Barcode Label Studio, Markdown Preview and tools using the shared file or result panels | Some previews used filenames or encoded values as alt text. Full previews now describe the image’s role, and redundant thumbnails use empty alt text beside their visible file details. The Base64 preview button has a name that also works when its thumbnail falls back to an icon. The cropper receives a label for the image it generates. Base64 snippets and blocked Markdown images use labels that omit filenames and source URLs. Markdown images with author-supplied alt text retain that text. |

The other public pages, shared layouts, native images, Next.js images and preview fallbacks were reviewed. Existing labels on the QR preview, artwork fields and image comparisons already describe their roles. User-authored Markdown can contain document headings of its own after input.

## Static validation

Run `pnpm build:cloudflare`, then `pnpm seo:audit`. The audit reads `out/` by default and accepts another export directory as its first argument.

| Check | Baseline export | Fresh Cloudflare export |
| --- | ---: | ---: |
| Content pages | 109 | 109 |
| Image elements on content pages | 438 | 438 |
| Images missing an alt attribute | 0 | 0 |
| Content pages missing an H1 | 0 | 0 |
| Content pages with multiple H1s | 2 | 0 |
| Missing page titles | 0 | 0 |
| Missing meta descriptions | 0 | 0 |
| Missing or incorrect canonicals | 0 | 0 |
| Duplicate title or description groups | 0 | 0 |
| Broken internal links or fragment targets | 0 | 0 |
| Sitemap entries | 107 | 107 |
| Incorrect or missing sitemap URLs | 0 | 0 |
| Errors / warnings | 2 / 0 | 0 / 0 |

The audit checked 3,622 distinct internal link destinations per referring page, summed across the export. It excludes the two generated error documents and the Google verification HTML file from content checks. It includes the two public preview pages in content checks and verifies that their `noindex` pages stay out of the sitemap.

The script exits with status 1 for missing image attributes, invalid H1 counts, missing titles, canonical errors, broken internal links, and sitemap errors. Missing descriptions and duplicate title or description groups are advisory. Explicitly empty alt text passes. The HTML parser distinguishes real markup from examples inside scripts and includes hidden streaming markup when counting H1s. Sitemap checks cover the production origin, emitted routes, canonicals, indexability, duplicate URLs and coverage.

## Modified files

| Files | Changes |
| --- | --- |
| `app/components/layout/brand-logo.tsx`, `header.tsx`, `footer.tsx` | Explicit alt text for each shared logo use and preserved accessible home links. |
| `app/components/organizer/layout/organizer-shell.tsx` | Explicit decorative alt text for the organizer logo inside its named link. |
| `app/tools/calculators/browser-date-calculator.tsx`, `app/tools/calculators/age/page.tsx`, `app/tools/calculators/date-difference/page.tsx` | A single prerendered layout, browser-local date initialization, and heading semantics. |
| `app/tools/image/base64/page.tsx`, `compress/page.tsx`, `convert/page.tsx`, `crop/page.tsx`, `resize/page.tsx`, `rotate/page.tsx` | Context-specific previews, decorative thumbnails, and a named Base64 preview control. |
| `src/components/tools/shared/file-list.tsx`, `file-preview.tsx`, `result-panel.tsx` | Removed filenames from alt text in shared thumbnails and previews. |
| `src/components/tools/processors/image/base64-image.ts` | Removed the uploaded filename from generated HTML snippets. |
| `app/tools/business/barcode-label-studio/page.tsx`, `app/components/tools/developer/tools/markdown-preview.tsx` | Labels for barcode proofs and Markdown images that avoid copying data values and image URLs. |
| `scripts/seo-audit.mjs`, `package.json`, `pnpm-lock.yaml` | Added the audit command with HTML and sitemap XML parsing. |
| `TECHNICAL_SEO_FIX_REPORT.md` | Recorded implementation and verification results. |

The starting workspace already included Bing verification edits in `app/layout.tsx` and `public/BingSiteAuth.xml`, plus the IndexNow key in `public/`. Those changes were preserved. The fresh export contains the Bing and Search Console meta tags, the verification files, the IndexNow key and `ads.txt`. Exported `sitemap.xml` and `robots.txt` matched the live files. The existing AdSense verification, consent, and Cloudflare deployment configurations were preserved.

## Build and test results

| Verification | Result |
| --- | --- |
| `pnpm lint` | Passed. |
| `pnpm exec tsc --noEmit` | Passed. |
| `pnpm test` | Passed, with 40 QA audit checks and 89 automated tests. |
| `pnpm build:cloudflare` | Passed and generated `out/`. |
| `pnpm seo:audit` | Passed with 0 errors and 0 warnings. |
| Audit fixtures | Passed cases for clean markup, advisory-only findings, missing and duplicate headings, missing alt, broken paths and fragments, and incorrect or malformed sitemaps. |
| Headless Chrome at mobile width | Both calculators hydrated with one H1 and defaulted to the emulated timezone’s local date. The header showed the matching logo in light and dark modes. The cropper and Base64 preview rendered accessible labels with a test upload and kept its filename out of the alt text. |

## Remaining verification

The original 117 Bing results could not be independently reproduced. A fresh Bing scan of the production site is needed to confirm how Bing classifies the live pages. The audit checks exported markup and files. Interactive image behavior was reviewed separately.

No Git commit, push, or deployment commands were run as part of this work. The Git reflog recorded commits and pushes by a process outside this session during the implementation. No history was rewritten.
