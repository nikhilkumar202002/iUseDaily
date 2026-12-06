# iUseDaily Bulk Product Image Studio

## What shipped

The studio is registered at `/tools/image/product-image-studio`. It prepares JPG, PNG and WebP product photos with shared or individual settings. The workflow covers orientation and rotation, sizing and cropping, foreground placement, backgrounds, text or logo watermarks, output encoding, SKU filenames, ZIP downloads and CSV reports. Saved presets contain settings and can be exported or imported as versioned JSON.

The collection has duplicate detection, thumbnail previews, selection, size and filename sorting, desktop drag reorder and keyboard-accessible move buttons. The result view shows original and processed previews, zoom, dimensions, filenames, file sizes and the measured size difference. A failed image leaves other completed results available for download. Cancelling a batch stops the active worker and preserves already completed results.

## Existing code and reuse

| Existing feature | Reuse or decision |
| --- | --- |
| Image Compressor | Reviewed its single-image encoder, target-size loop and sequential batch behavior. The studio encodes its final canvas directly so it can preserve chosen dimensions, transparency and the result of the watermark pass. |
| Image Resizer | Reviewed its fit and crop geometry. The studio adds exact versus proportional canvas dimensions, alpha-based placement, padding and offsets, which require a separate composition plan. |
| Image Converter | Extracted the existing lazy JSZip generation into a shared helper. The converter retains its existing compression settings and filenames. The studio stores already encoded rasters in ZIP without an additional deflate pass. |
| Image Cropper and Image Rotator | Reviewed their independent canvas operations. Fill and crop and quarter-turn rotation are part of the studio's composition pass, so outputs are encoded once. |
| Background Remover | Extracted the existing ONNX segmentation engine from its worker. Both tools use the same model, loading progress, optimizer, WebGPU path and WASM fallback. The studio works directly with the alpha mask. It skips an intermediate PNG export. |
| Shared tool UI and utilities | Reused the tool page, workspace, sidebar, upload, process button, FAQ, related tools, download helper and raster validation. The comparison component is shared with Background Remover. |

## Processing and limits

The browser validates signatures, PNG integrity, dimensions, decoded pixels and byte budgets before accepting an image. It uses a local SHA-256 fingerprint to skip byte-identical files, and accepts distinct images that have the same name. Thumbnail edges are limited to 480 px.

Processing is sequential. A route-scoped worker decodes the source with browser orientation, applies a quarter-turn if requested, runs optional AI, reads visible alpha bounds and composes the result on an output canvas. It fits or crops the image proportionally, applies the selected background and watermark, and encodes directly. A browser without a usable worker can run non-AI processing with an HTML canvas. The queue reports actual completed counts and model bytes. AI processes one source at a time. An AI failure remains visible until the user retries or explicitly retries without it.

Transparent PNG and supported WebP preserve alpha. JPG requires an opaque canvas. On an opaque source, changing only the canvas colour leaves the photograph's original background visible. Lossless PNG has no lossy quality control. The JPG and WebP target-size path makes up to six total encodes at fixed output dimensions. It reports a miss when the measured bytes exceed the target. When the format and dimensions match, no edits are configured and metadata retention is requested, eligible files can preserve the original bytes. Canvas re-encoding removes source EXIF and does not persist the input file to the browser's storage.

| Budget | Limit |
| --- | --- |
| Product files | 20 per collection |
| Individual source | 15 MiB, 20 megapixels, 6,000 px per side |
| Collection | 60 MiB and 64 megapixels |
| Encoded canvas | 16 megapixels and 5,000 px per side |
| Backgrounds and logos | 8 megapixels per file, 20 MiB across attachments |
| Completed output files | 64 MiB combined |
| ZIP contents | 64 MiB including selected originals, if explicitly included |
| CSV mapping and preset import | 256 KiB each, up to 1,000 mapping rows or 30 saved presets |

Archives use flat, sanitized filenames with case-insensitive collision handling. Optional original entries are placed in an explicit `originals/` folder. Reports escape spreadsheet formula prefixes and retain errors and target-size warnings. Browser-managed source URLs, output URLs, bitmaps, canvases and inference workers are released as their workflows finish, reset or unmount.

## Model, dependencies and hosting

The model is the existing U²-Net-P ONNX export under Apache 2.0, SHA-256 `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8`. The publisher confirmed the release license applies to the model weights. The existing attribution and ONNX conversion notice ship under `/background-remover/`. ONNX Runtime Web 1.31.1 is MIT and its runtime distribution includes Microsoft's license and third-party notices. The studio uses the existing JSZip 3.10.2 under its MIT option and the installed Zod 4.6.7 under MIT to validate imported preset settings. No dependency or cloud service was added for this studio. [U²-Net model license confirmation](https://github.com/xuebinqin/U-2-Net/issues/208) · [ONNX Runtime Web](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · [JSZip license](https://github.com/Stuk/jszip/blob/main/LICENSE.markdown)

The model is 4,574,861 bytes. The existing WASM backend plus weights totals 19,502,176 raw bytes. The JSPI WebGPU backend plus weights totals 22,617,745 raw bytes. The largest individually served asset is 17,920,659 bytes, within Cloudflare's 25 MiB per-file limit. Model and runtime assets use the existing same-origin immutable cache configuration and load only for an AI job. No R2 bucket, inference API or additional infrastructure is required. [Cloudflare static asset limits](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

## Marketplace references

The following presets are starting points. Size, placement, background and format can be edited. Watermark controls are disabled on the Amazon white-photo and eBay listing presets. The studio does not attempt to validate marketplace approval.

| Preset | Starting dimensions | Verified guidance on December 5, 2026 |
| --- | --- | --- |
| Shopify square | 2,048 × 2,048 | Shopify's recommendation for square product media. [Shopify](https://help.shopify.com/en/manual/products/product-media/product-media-types) |
| WooCommerce square | 800 × 800 | WooCommerce's suggested minimum for good display. Individual themes can use different crops. [WooCommerce](https://woocommerce.com/document/adding-product-images-and-galleries/) |
| Etsy listing | 2,000 × 2,000 | Etsy's recommended size. Keep a separate unedited listing photo where required. [Etsy image guidance](https://help.etsy.com/hc/en-us/articles/115015663347-Requirements-and-Best-Practices-for-Images-in-Your-Etsy-Shop) · [Etsy edited-image terms](https://help.etsy.com/hc/en-us/articles/44297885802647-How-Do-Etsy-s-Listing-Image-Requirements-Apply-to-My-Listings) |
| eBay listing | 1,600 × 1,600 | Recommended display size. eBay's general picture policy prohibits watermarks and added borders. [Sizing guidance](https://www.ebay.com/help/selling/listings/creating-managing-listings/add-pictures?id=4148) · [Picture policy](https://www.ebay.com/help/policies/listing-policies/picture-policy?id=4370) |
| Amazon white product photo | 2,000 × 2,000 | The studio chooses the starting size. Amazon's main image guidance covers white backgrounds and added graphics. Category exceptions may apply. [Amazon Seller Central](https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en_us) |

Flipkart's public seller FAQ did not establish one image size across categories. Instagram's official help page requested sign-in during this review. The generic 1,080 × 1,080 and 1,080 × 1,350 social presets are available without platform-specific claims. [Flipkart seller FAQ](https://seller.flipkart.com/faq) · [Instagram image guidance](https://help.instagram.com/1631821640426723)

## Search and privacy

The tool uses the registry for discovery in All Tools, Image Tools, search and the sitemap. The title, canonical URL, Open Graph and Twitter metadata, WebApplication structured data and breadcrumbs come from the established route layout. The page includes ten FAQs and links to seven existing tools. The verified catalog changed from 32 to 33 tools, seven to eight Image tools and 60 to 61 sitemap URLs.

Images, filenames, watermarks, SKU data, CSVs, masks and results stay in browser memory during processing. Only explicit preset configuration is saved to local storage. AI downloads ordinary same-origin assets. The existing AdSense verification, ads.txt, consent and release controls, robots, public canonicals, legal pages and Cloudflare static caching policies continue to apply.

## File changes

| Paths | Summary |
| --- | --- |
| `app/tools/image/product-image-studio/` | Workspace, editing panel, state and queue controls, saved presets, metadata and educational content |
| `src/components/tools/processors/image/product-studio/` | Typed settings, raster intake, geometry, naming and CSV, preset schema, pipeline and worker |
| `src/components/tools/processors/image/background-remover/{segmentation,worker}.ts` | Shared inference engine and existing standalone worker integration |
| `src/components/tools/processors/image/{archive,convert-image}.ts` | Shared lazy archive creation |
| `src/components/tools/shared/image-comparison.tsx`, `app/tools/image/background-remover/page.tsx` | Shared zoom and image comparison, including different output aspect ratios |
| `app/config/{tools,category-content,tool-editorial}.ts`, `app/(marketing)/categories/[slug]/category-content.ts`, `app/lib/{seo.tsx,tool-search.ts}` | Registry, category integration, metadata and search |
| `scripts/product-image-studio.test.mjs` | Regression tests for composition, alpha bounds, filenames and CSV, validation and preset constraints |

## Verification and benchmarks

### Test results

- `pnpm lint`, `pnpm test` and `pnpm build:cloudflare` passed. The test command reported 40 processor audit checks and 48 passing Node tests, including five studio regressions. The build checked TypeScript and generated 67 static pages. The local Wrangler smoke test verified 61 public routes and canonicals, discovery metadata, release gates and the PDF.js asset.
- Chrome 158.0.8127.108 on the local Cloudflare export processed single and mixed JPG, PNG and WebP inputs, rejected damaged and unsupported files, skipped byte-identical copies and accepted distinct files sharing a name. The browser test exercised drop, selection, sorting, drag reorder, keyboard move controls, duplicate output names and the 20-image limit.
- The browser reopened the output files to verify format signatures, dimensions, alpha, size and filenames. Pixel samples checked subject centring, padding, a white backdrop, a replacement background and a logo watermark. The text watermark was checked by counting actual rendered watermark pixels. Additional cases covered fit, fill and crop, a full-resolution 9 MP output, byte-identical original JPG passthrough, a met WebP size target, an unmet JPG target, canvas aspect lock and individual overrides. A separate WebP check measured alpha 0 at the canvas corner and 128 at the semitransparent subject.
- The browser checked mapped SKU filenames, case-insensitive name collisions, both ZIP selections, explicit original inclusion and CSV output containing completed and failed records. It saved, loaded, renamed, deleted, exported and reimported local presets. Background Remover still produced a transparent PNG after sharing its segmentation code. Image Converter still produced a valid two-image ZIP after sharing the archive helper.
- A startup download failure produced a failed item. Explicit retry without AI preserved the photo's background, and a subsequent AI retry removed it. A separate WebGPU startup failure transitioned to the independent WASM runtime. Another test cancelled during the second image after the first had completed and reopened the one-result ZIP. The non-AI workerless Canvas fallback produced a valid PNG.
- WebKit 27.2 emulating a 390-px iPhone viewport passed dark mode, touch file selection, collapsible settings, processing, transparency and actual PNG download. There was no horizontal overflow. The desktop checks used synthetic fixtures and the public-domain NASA portrait and CC0 cat samples from scikit-image. [Fixture provenance](https://scikit-image.org/docs/stable/api/skimage.data.html)
- The Chrome studio run recorded 70 same-origin HTTP requests, zero request bodies, zero third-party requests and zero page runtime errors. The worker and model were absent before processing. The model was absent from non-AI jobs. The ZIP chunk first loaded when preparing an archive. Unrelated route checks covered the homepage, Image Tools category, guides, legal, Image to PDF and Background Remover. Both category search and the All Tools query found the studio.

### Measured performance

These local single-run timings use an Apple M5 Mac and the Wrangler export. Batch processing times run from the user action through the completed status. Upload time runs until the complete card collection is visible. Asset times will differ on public connections. Mobile emulation uses desktop hardware.

| Measurement | Observed |
| --- | ---: |
| Initial studio route JavaScript | 49,458 decoded bytes, 16,215 transfer bytes |
| All initial JavaScript, including shared files and prefetches | 211,134 transfer bytes across 21 script files |
| Studio worker, fetched at first processing action | 9,893 decoded bytes |
| Initial cumulative layout shift | 0.0000 |
| Four mixed-format photos, 240 × 220 PNG output | 116 ms total |
| One 3,000 × 3,000 PNG without AI | 113 ms, 182,704-byte output |
| WebGPU, 512 × 512 portrait to 600 × 600 PNG | 842 ms including initialization and local fetch |
| WASM fallback, 512 × 512 portrait to 1,200 × 1,200 PNG | 1,314 ms including the failed GPU attempt and local fetch |
| 20 files at 64 MP decoded total, 1,355,824 source bytes | 416 ms to accept, 838 ms to process, 66 ms to package |
| Workerless Canvas, one image to 1,200 × 1,200 PNG | 128 ms |
| Emulated iPhone, one image to 600 × 600 PNG | 53 ms |

The export loaded 2 stylesheet resources. Peak browser memory and real-device timings were outside the measured run.

## Remaining limitations

AI saliency estimates the foreground at 320 × 320. Glass, fine chains, shadows, fur and multiple products can require review or manual correction. A custom uploaded background image is centre-cropped. Manual crop handles and tiled watermarks are outside the implemented workflow. The studio processes a still frame from animated sources when re-encoding, and preserved-pixel exports depend on browser codec support. Large exports and ZIPs still use memory, and device-specific limits can be lower. The target encoder trades lossy quality for bytes within the requested canvas size. Browser emulation does not represent real phone hardware.

## Deployment

Install dependencies using `pnpm install --frozen-lockfile`. Run `pnpm lint`, `pnpm test` and `pnpm build:cloudflare`, then serve `out/` locally with `pnpm exec wrangler dev --ip 127.0.0.1 --port 8787`. Open `/tools/image/product-image-studio` for a local check. Publish the generated export through the existing Cloudflare Workers release workflow. No deployment was performed.
