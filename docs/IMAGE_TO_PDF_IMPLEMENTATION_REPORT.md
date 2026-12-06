# iUseDaily Image to PDF implementation report

## Existing implementation

The converter was already registered at `/tools/pdf/from-image`. It accepted multiple images, offered drag and arrow reordering, and generated PDFs in the browser with a deferred pdf-lib import. It supported A4, US Letter and pages sized to the image. Its upload path decoded all selected images concurrently and used full-source object URLs for previews. It had per-file and count limits, but no aggregate byte or pixel limit, duplicate detection or per-image rotation. Fill mode could draw over the requested margins, and starting another conversion cleared the selection.

## What changed

- Browse or drop JPG, JPEG, PNG and WebP files in multiple batches. The tool skips exact duplicates, unsupported files and files that fail validation, while keeping valid images.
- Thumbnail cards show page numbers, filenames, source sizes and dimensions. Drag and drop or use the keyboard- and touch-accessible arrows, sort by filename or reverse the order, rotate either way, and remove files individually or all at once.
- Choose A4, A3, A5, US Letter, US Legal or original image dimensions. A4, Auto orientation, 5 mm margins, Fit to page and Original quality are the defaults.
- Choose Portrait, Landscape or Auto orientation, 0, 5, 10 or 20 mm margins, and Fit to page, Fill page or Original size. Original size avoids upscaling.
- Choose Original, High, Medium or Low quality. Set a filename or use `iusedaily-images.pdf`. The tool removes redundant extensions and sanitizes invalid filename characters.
- Real stage and page progress appears during conversion. The result shows the filename, page and image counts, and the measured PDF size. Users can download, open a native preview in supported browsers, and convert again with the same images.
- The workspace uses the shared tool layout with an adjacent configuration panel on desktop and the upload, page order, settings, action and result in sequence on mobile.

## PDF generation and memory

The upload path checks source signatures and dimensions before decoding. PNG chunk checksums and container checks catch some malformed inputs that browsers may otherwise display partially. The tool still requires successful browser decoding before a file is accepted. It uses local SHA-256 fingerprints for exact duplicate detection and creates JPEG thumbnails with a maximum edge of 320 px.

At conversion time the engine loads pdf-lib and processes one ordered image at a time. Compatible JPEG bytes are embedded directly. Compatible PNGs are embedded from their pixel data, including alpha, using PDF image streams. WebP and inputs that require orientation or format normalization are decoded by the browser and encoded for the PDF. Camera orientation is honored where the browser supports it. Manual quarter-turn rotation uses PDF drawing transforms and keeps compatible source data intact. Transparent regions are composited over a white PDF page.

Physical page sizes use 72 points per inch and 25.4 mm per inch. Original image dimensions maps one pixel to one point plus the selected margins. Auto orientation follows each oriented image. The engine centers all images, preserves their aspect ratio and clips Fill mode to the inner margin rectangle. High, Medium and Low cap the long edge at 3,200, 2,200 and 1,400 px respectively, and use browser JPEG quality settings of 0.90, 0.78 and 0.60 for opaque images. Transparent images use PNG in all quality modes.

| Limit | Value |
| --- | --- |
| Images | 30 per PDF |
| Source bytes per file | 25 MiB |
| Source bytes in the collection | 60 MiB |
| Decoded pixels per image | 20 megapixels |
| Decoded pixels in the collection | 72 megapixels |
| Source edge length | 12,000 px |

These limits are configured in `image-input.ts`. Decodes and PDF embeds run sequentially, canvas buffers are cleared after use, and transient decode URLs are released immediately. Preview URLs are released after removal or navigation. Result URLs are released on reset, replacement, editing or navigation. pdf-lib retains document streams until serialization, so peak memory depends on the sources, raster content and browser.

## Search and privacy

The canonical URL is `https://iusedaily.app/tools/pdf/from-image`. The registry supplies the updated title and description to the existing metadata generator, including Open Graph and Twitter metadata. The existing breadcrumb and application structured data, canonical resolution and sitemap architecture are retained. The route uses the H1 “Convert Multiple Images to PDF” and includes eight FAQs, practical examples for assignments, scans and receipts, and links to six existing PDF and image tools.

All image data, filenames, settings and generated PDFs are processed in the browser. The workspace and result retain analytics masking. The implementation introduces no upload endpoint, conversion service, analytics events, or new dependencies. AdSense verification, publisher configuration, `ads.txt`, consent configuration, ad activation, privacy policy, robots and caching rules were outside the change.

## Files

| Path | Change |
| --- | --- |
| `app/tools/pdf/from-image/page.tsx` | Converter UI, page management, settings, progress and result lifecycle |
| `app/tools/pdf/from-image/layout.tsx` | Educational content and links on the canonical page |
| `src/components/tools/processors/pdf/image-input.ts` | Container checks, input budgets, local duplicate detection and thumbnail generation |
| `src/components/tools/processors/pdf/image-to-pdf.ts` | Page geometry, clipping, quality, rotation and PDF generation |
| `app/config/tools.ts`, `app/config/tool-editorial.ts` | Catalog metadata and route worked example |
| `app/config/category-content.ts`, `app/(marketing)/categories/[slug]/category-content.ts` | PDF category references |
| `app/components/tool-detail/tool-page-layout.tsx`, `app/components/tool-detail/types.ts` | Optional tool heading and masked result slot |
| `src/components/tools/shared/file-upload.tsx`, `src/components/tools/shared/result-panel.tsx` | Optional compact upload and file validation controls, plus a preview link |
| `scripts/image-to-pdf.test.mjs` | Five regression tests for inputs, filenames, layout and generated PDF objects |
| `IMAGE_TO_PDF_IMPLEMENTATION_REPORT.md` | This report |

## Measurements and verification

`pnpm lint`, `pnpm test` and `pnpm build:cloudflare` passed. The test command ran 40 processor audit checks and 38 Node tests, including five new PDF converter tests. The build completed TypeScript checking and generated 65 static pages.

Chrome 158.0.8127.108 was tested against the local Wrangler-served export. The desktop run exercised single and multiple JPEGs, mixed JPEG/PNG/WebP, transparency, EXIF orientation, upload by drop, corrupt and unsupported files, duplicate rejection, filename sorting, reverse order, desktop dragging, keyboard movement, rotation, removal, clearing and repeat conversions. It generated documents with every page size, orientation, margin, fitting and quality option. The suite reopened the outputs and checked page counts, dimensions and original JPEG bytes. PDF.js rendered selected pages to verify order, clockwise rotation, the white background through PNG alpha and fill clipping inside the margins. The native Preview link also opened the Blob in a new Chrome tab.

At an emulated 390 px mobile viewport, the dark theme displayed without horizontal overflow. The file picker, touch reorder and rotation controls, settings, PDF download and FAQ toggles worked. The downloaded two-page PDF reopened with the expected orientation. The desktop converter recorded zero JavaScript runtime errors. The preview and conversion network check recorded no request bodies or third-party requests on the tool page.

| Measurement | Local Chrome result |
| --- | --- |
| Initial JavaScript, including shared bundles and link prefetches | 199,614 transfer bytes across 20 resources |
| PDF-library chunk | 175,846 transfer bytes and 422,181 decoded bytes, requested on first conversion |
| Initial cumulative layout shift | 0 |
| First conversion, one small JPEG | 119 ms, 2,369-byte PDF |
| Repeat conversion, four mixed images | 99 ms, 4,999-byte PDF |
| 30 JPEGs, 60 megapixels total, 378,323 source bytes | 534 ms to accept the batch and 108 ms to convert, 391,159-byte PDF |

These are single local measurements. Conversion times run from the automation click through the visible result. Upload timing runs from submitting the batch until all cards are present. The PDF chunk was absent before conversion, on the homepage and on the Word Counter route. The export served two stylesheet links on the converter, and Wrangler returned `Cache-Control: public, max-age=31536000, immutable` for the hashed JavaScript.

For a synthetic 3,400 × 1,900 JPEG with 5,500,626 source bytes, Original, High, Medium and Low produced PDFs of 5,501,666, 4,033,471, 1,227,055 and 208,600 bytes respectively. These figures describe that fixture. Actual output size depends on the input and browser encoder.

## Remaining limitations

- Image-only pages have no OCR or selectable text. Animated PNG and WebP are rendered as a still image.
- Exact byte-for-byte duplicates are skipped, even if renamed. Browser normalization can alter color representation or precision for unusual formats, profiles or high-bit-depth inputs.
- Large batches can still exceed device memory. Very large results may take longer to save, and native preview availability depends on the browser.
- Mobile coverage uses Chromium touch and viewport emulation. Physical iOS and Android devices were outside this run.

## Deployment

Run `pnpm lint`, `pnpm test`, and `pnpm build:cloudflare`. The production static files are written to `out/`. Serve them locally with `pnpm exec wrangler dev --ip 127.0.0.1 --port 8787` and open `/tools/pdf/from-image`. For a release, use the existing Cloudflare Workers procedure with `pnpm exec wrangler deploy` after generating the export. No deployment was performed.
