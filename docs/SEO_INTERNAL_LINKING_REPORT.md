# SEO Internal Linking Report — iUseDaily

Method: every HTML file in the static export (`out/`) was parsed. For each sitemap URL I counted the number of **other pages** that link to it with a normal crawlable `<a href>`. JavaScript-only navigation is not counted.

## Architecture

```
Home ──► 8 category cards, popular tools, workflows, latest guides, /tools, /guides
 │
 ├─ Header/footer (every page) ──► Tools, Categories, Guides, About, Contact, legal pages
 │
 ├─ /tools (all tools directory) ──► all 64 tools
 ├─ /categories ──► 8 categories
 │     └─ Category page ──► its tools, related guides (top 3), other categories, privacy policy
 │
 ├─ Tool page ──► breadcrumbs (Tools › Category), related tools, related guides (via ToolEditorial)
 │     └─ Developer tool page ──► Developer Toolkit
 │
 ├─ /tools/developer/toolkit ──► all 28 developer tool pages (server-rendered list)
 ├─ /tools/india ──► GST, EMI, time converter, 4 task tools, 6 guides     (new links)
 │
 └─ /guides ──► every guide, grouped by category
       └─ Guide ──► its tools, related guides, sources
```

Related guides appear on tool and category pages **automatically**: a guide that lists a tool in `tools: [...]` is linked from that tool's page. This is why adding 11 guides improved linking across the site without any hand-placed links.

## Orphan pages

**Before:** 0. **After:** 0. Every sitemap URL is linked from at least three other pages, and there are no broken internal links.

The only HTML file not reachable by links is the Google verification file, which is intentional.

## Inbound links, before → after

Number of other pages linking to each URL:

| Page | Before | After |
|---|---|---|
| /tools/image/background-remover | 3 | 5 |
| /tools/business/document-generator | 4 | 7 |
| /tools/image/product-image-studio | 4 | 7 |
| /tools/data/excel-csv-cleaner | 5 | 8 |
| /tools/pdf/from-image | 5 | 6 |
| /tools/image/compress | — | 17 |
| /tools/developer/json-formatter | — | 16 |
| /tools/developer/jwt-decoder | — | 10 |
| /tools/business/barcode-label-studio | — | 10 |

The baseline crawl recorded only the 25 lowest counts, so "—" means the page was not in that list before (it already had at least six inbound links).

Medians after the change:

| Page group | Pages | Min | Median |
|---|---|---|---|
| Original tools | 36 | 3 | 8 |
| Developer tools | 29 (incl. toolkit) | 4 | 7 |
| Guides | 23 | 3 | 9 |
| Hubs, legal and main pages | 19 | — | 110 (header/footer) |

## Changes made

1. **Eleven new guides plus the rewritten developer guide.** These add contextual links to:
   - Background Remover, Product Image Studio, Image to PDF and Image Compressor;
   - the Data Cleaner, Document Generator and Barcode Studio;
   - the JSON, JWT, TypeScript, API Compare, Mock Data, Regex, Timestamp, cURL and Code Diff tools.
2. **`/tools/india`** now links four task-relevant tools and six guides, with descriptive anchor text.
3. **`/guides`** has CollectionPage markup listing every guide. Its featured guide is chosen by slug instead of array position, so adding guides can't silently change it.
4. **`/categories`** has CollectionPage markup listing the eight categories.
5. **Anchor text** is descriptive everywhere: tool names, guide titles and task descriptions. No "click here" links were introduced.

## Remaining weak spots and recommendations

| Page | Inbound | Suggestion |
|---|---|---|
| /tools/pdf/to-text | 3 | Link from the PDF privacy guide and a future "copy text from a PDF" section |
| /tools/image/base64 | 3 | Link from the developer guide's encoding list ("for images, use Image to Base64") |
| /tools/text/lorem-ipsum | 3 | Link from the Mock Data Generator FAQ (prose vs structured data) |
| /tools/calculators/date-difference | 3 | Link from the Age calculator's related tools |
| /guides/prepare-product-images-for-ecommerce | 3 | Gets one more link once it ranks in the Image category's top 3 related guides, or link it from the Background Remover editorial |

These are small, contextual additions. Do them only where the link helps the reader. The aim is not to raise every count.

## 8 December 2026 crawl

The new JSON report records all canonical inbound and outbound route relationships and traverses followable internal URLs from the homepage. It found zero unreachable indexable pages in both snapshots. The newer export contains 3,623 distinct same-host link values per referring route versus 3,622 before this round. The total includes anchor and query links, so it differs from the number of cross-page graph edges.

The homepage now links directly to Image to PDF from its photo workflow. Priority pages feature six relevant next-tool links that support the current task. Guide suggestions prioritize shared tools before category-only overlap. All 64 tool routes remain discoverable through the all-tools directory, their categories, or both. The 23 guides remain linked from the guide directory and contextual recommendations.
