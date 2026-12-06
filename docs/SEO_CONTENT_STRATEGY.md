# SEO Content Strategy — iUseDaily

## Principles

1. **The tool comes first.** On every tool page the working interface sits above the instructions, FAQs, worked example and limitations. Content supports the tool and never pushes it below the fold.
2. **Only document what exists.** Every guide was written against the tool's code: its limits, formats and option names. Where a capability is best effort, the copy says so. For example, the image compressor reports when it cannot reach a target size.
3. **Enhance canonical pages before creating new ones.** Long-tail intents such as "compress image to 50 KB" are served by presets on the existing tool page plus one how-to guide. Per-size landing pages (20 KB, 50 KB, 100 KB…) were **not** created, because they would be near-duplicates, which Google treats as doorway pages.
4. **No invented facts.** No authors, testimonials, usage counts, ratings or screenshots were added. Guides are attributed to the iUseDaily organisation and carry real dates.

## Content pillars

| Pillar | Hub | Tools | Guides |
|---|---|---|---|
| Documents and PDFs | /categories/pdf | 8 PDF tools | merge, compress for applications, images to PDF, PDF privacy |
| Images | /categories/image | 9 image tools | compress to 50 KB, JPG/PNG/WebP, resize for applications, background removal, product images |
| Business and data | /categories/business, /categories/data | document generator, barcode studio, data cleaner | quotation, bulk barcodes, duplicate rows, small-business toolkit |
| Developers | /categories/developer, /tools/developer/toolkit | 28 developer tools | developer toolkit overview, JSON, JWT, JSON to TypeScript |
| Calculations | /categories/calculators, /tools/india | 7 calculators | GST, EMI |
| Everyday and study | /categories/text, /categories/other | text and utility tools | students, teachers, QR, passwords |

## Guides added or updated in this round

**New (11), all published 2026-12-06:**

1. How to Compress an Image to 50 KB Online
2. How to Convert Multiple Images into One PDF
3. How to Remove an Image Background for Free
4. How to Format and Validate JSON Online
5. How to Decode a JWT Token Safely
6. How to Convert JSON into TypeScript Interfaces
7. How to Remove Duplicate Records from Excel or CSV
8. How to Create a Professional Quotation Online
9. How to Generate Bulk Barcodes from Excel
10. Best Free Online Tools for Small Businesses
11. How to Prepare Product Images for E-commerce

**Rewritten (1):**

- Best Free Online Tools for Software Developers. Same URL. Published 2026-12-05, updated 2026-12-06. The old version predated the developer tools and linked none of them.

**Structure used.** Guides now support numbered steps, bullet lists and an FAQ block, rendered as visible HTML. The guide page shows:

- the table of contents, which now includes the FAQ;
- step-by-step instructions;
- a worked example, common mistakes and limitations where relevant;
- links to the tools and related guides;
- publication and modification dates.

No `FAQPage` schema was added. Google limits FAQ rich results to authoritative government and health sites, and the visible content is what matters.

**Screenshots** were not added. There are no real screenshots in the repository, and fabricating them is out of scope. Adding them is a recommended next step (see the 90-day plan).

## Long-tail intents: decisions

| Intent | Implemented? | How |
|---|---|---|
| Compress image to 20 / 50 / 100 KB | Yes | Target presets in Image Compressor; per-image "Within / Above target" badge; guide |
| Compress PDF to 200 KB | Partly | The tool optimises structure but does not recompress images. The existing guide explains this honestly. No size-specific page, because the tool cannot reliably hit a size. |
| Convert multiple JPG to PDF | Yes | Guide + refined title and description |
| Resize photo for online applications | Yes (existing) | Existing guide (with Kerala PSC source) and a new India hub section. No exam-specific presets: requirements must be verified per notification. |
| Remove image background to PNG | Yes | Guide |
| Bulk product image resizing | Yes | Guide |
| Remove duplicate rows from Excel | Yes | Guide |
| Generate quotation PDF | Yes | Guide |
| Generate barcodes from Excel | Yes | Guide |
| Format JSON / decode JWT / JSON to TypeScript | Yes | Guides |
| Compare API responses | Covered | Tool page, plus linked from the developer guide |
| Generate mock JSON data | Covered | Tool page, plus linked from the developer and TypeScript guides |

## Audience-specific pages: decision

Audience landing pages (students, teachers, designers, accountants, HR, logistics and others) were **not** created in this round. The existing pages already cover the main audiences:

- the students guide;
- the teachers guide;
- the developer guide and toolkit;
- the small-business guide;
- the e-commerce guide;
- the home page's "Who can use iUseDaily" section.

New audience pages would mostly re-list the same tools under different keywords, which the brief and Google's guidance both advise against.

Candidates that **would** add original value, if written later with real workflows:

- **Accountants:** a month-end checklist that uses the Data Cleaner to reconcile two exports, the GST calculator for spot checks, and Merge PDF for supporting documents.
- **HR teams:** cleaning a candidate list (duplicate emails, phone formats), protecting offer-letter PDFs, and a document checklist.
- **Logistics and warehouses:** a barcode-label workflow on thermal rolls with a scan-test procedure. This would extend the bulk barcodes guide.

## India

`/tools/india` grew from 97 words to a useful hub. The three canonical regional tools are unchanged; added on top:

- **Common tasks:** application photos and signatures under a KB limit, exact pixel dimensions, PDF upload limits, and GST invoices and quotations.
- **Six guides:** GST, EMI, resizing images for applications, compressing to 50 KB, PDF for applications, and quotations.
- **A clear statement** that requirements vary by notification and that iUseDaily is not affiliated with any government body.

No hreflang was added, because there is no separate language or regional version. The page keeps `lang="en-IN"` and `og:locale=en_IN`, as before.

## Next content priorities

Re-rank these with Search Console data once it is available.

1. Add real, captioned screenshots to the five highest-traffic guides.
2. A "Compress PDF to 200 KB" troubleshooting section inside the existing PDF guide. This should explain re-creating the PDF from resized images with Image to PDF at a lower quality, without promising a size.
3. A signature-image guide: crop, convert to JPG, resize to the stated pixels, compress under the KB limit. Use the existing tools only.
4. One informational page per high-interest HTTP status, only if Search Console shows status-code queries reaching `/tools/developer/http-status-codes`.
5. An invoice guide to pair with the quotation guide ("How to create an invoice online"), with the same honest tax caveats.
