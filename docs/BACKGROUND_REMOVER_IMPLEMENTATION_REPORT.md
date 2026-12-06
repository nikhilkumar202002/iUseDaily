# iUseDaily AI Background Remover implementation report

## Release

The Background Remover is available in the local static export at `/tools/image/background-remover`. It accepts JPG, JPEG, PNG and WebP, detects the foreground, and exports a transparent PNG at the decoded image dimensions. Users can drag, browse or paste an image, compare before and after side by side or with a keyboard-accessible slider, zoom, and download a separate PNG with a replacement color or image. The transparent download remains the primary action.

## Model and runtime selection

| Candidate | Findings |
| --- | --- |
| IMG.LY `@imgly/background-removal` | Offers IS-Net segmentation with WebGPU and CPU/WASM. The documented quantized example downloads roughly 44 MB of model data, in chunks, before runtime overhead. The package can fetch its files from IMG.LY or use its configurable public asset path. The published package uses AGPL, which carries corresponding-source and notice obligations for covered distribution and network use. Commercial licensing is also available from the vendor. This integration would add licensing and hosting decisions for its model artifacts. [IMG.LY project and licensing](https://github.com/imgly/background-removal-js/blob/main/README.md#license) · [Model download and WASM notes](https://github.com/imgly/background-removal-js/issues/134) |
| Transformers.js | Apache 2.0 JavaScript pipeline library with WebGPU and WASM support through ONNX Runtime. Individual model licenses and weights still need review. Its download size, accelerator coverage, quality and memory use depend on the selected model, precision and browser. It supports local assets as well as model repository downloads. This tool has one fixed ONNX graph and a small preprocessing pipeline. [License](https://github.com/huggingface/transformers.js/blob/main/LICENSE) · [WebGPU guide](https://huggingface.co/docs/transformers.js/en/guides/webgpu) |
| ONNX Runtime Web 1.31.1 | MIT inference runtime with standalone browser builds. Provides a tested WebGPU path with JSPI and an independent WASM fallback. Each runtime uses the same model, and all required files fit in same-origin Cloudflare static assets. [Package](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · [Web deployment guide](https://onnxruntime.ai/docs/tutorials/web/deploy.html) |
| U²-Net-P and other segmentation models | U²-Net-P is a general foreground saliency model with a 320 × 320 input and a 4,574,861-byte ONNX checkpoint. The full U²-Net artifact is about 176 MB. MODNet is designed for portrait matting. The BRIA RMBG-1.4 public weights require a commercial agreement for commercial use. BiRefNet has MIT checkpoints, including a published 473 MB FP16 512 × 512 export that would require different hosting and significantly more download and model memory. U²-Net-P fits the mobile and static asset requirements, with predictable tradeoffs for fine detail. [U²-Net releases](https://github.com/xuebinqin/U-2-Net) · [rembg model catalog](https://github.com/danielgatis/rembg#models) · [MODNet](https://github.com/ZHKKKe/MODNet) · [BRIA model terms](https://huggingface.co/briaai/RMBG-1.4) · [BiRefNet model terms](https://huggingface.co/ZhengPeng7/BiRefNet/discussions/23) · [BiRefNet FP16 artifact](https://huggingface.co/onnx-community/BiRefNet_512x512-ONNX/blob/main/onnx/model_fp16.onnx) |

The selected weights are the rembg `v0.0.0` ONNX export of the original U²-Net-P checkpoint, SHA-256 `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8`. The U²-Net owner explicitly confirmed Apache 2.0 applies to the released models, and identified DUTS as training data. The deployed files contain the weights and the accompanying attribution. DUTS images and annotations are outside the distribution, and the training dataset maintains separate rights. [Model license confirmation](https://github.com/xuebinqin/U-2-Net/issues/208) · [DUTS dataset terms](https://saliencydetection.net/duts/) · [Exact rembg artifact](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx)

Apache 2.0 permits commercial use and object redistribution with the license, applicable attribution and modification notices. The original license text, paper credit and ONNX conversion notice ship with the model. ONNX Runtime Web and `onnxruntime-common` are MIT. The resolved npm dependency tree also includes FlatBuffers 25.9.23 and Long 5.3.2 under Apache 2.0, Platform 1.3.6 under MIT, Protobuf.js 7.6.6 and its `@protobufjs/*` helper packages under BSD 3-Clause, and guid-typescript 1.0.9 under ISC. The static export distributes the prebuilt WASM and browser modules from the pinned npm release with Microsoft's license and third-party notices from the corresponding release. These permissive licenses do not require publishing the app source. [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) · [Microsoft release notices source](https://www.nuget.org/packages/Microsoft.ML.OnnxRuntime.Managed/1.31.1)

## Architecture and browser limits

1. The route reuses the shared uploader and image validation logic. It checks file signatures, dimensions and PNG integrity before decoding, then confirms that the browser can decode the source. The same validation applies to replacement background images.
2. The Remove background action starts a dedicated module worker. It streams the exact model asset with byte progress, then initializes a same-origin ONNX Runtime module. WebGPU is selected when the browser exposes it and supports JSPI. Initialization or inference failure on that path triggers single-threaded WASM. Cancellation terminates the worker. Repeated successful jobs reuse the inference session.
3. The worker decodes camera orientation, resizes the inference input to 320 × 320 and normalizes it for U²-Net-P. It reads the primary foreground mask, upsamples it to the original dimensions and applies it to the source alpha. Soft edges and existing source transparency carry through to the PNG. The checkerboard is CSS in the comparison UI.
4. Replacement backgrounds are composed inside the worker. Solid colors fill the canvas, and background images center-crop to cover it. Both customized and transparent downloads use genuine PNG encoding. The app releases thumbnails, output URLs, canvas buffers and inference tensors. Reset or navigation also terminates the worker.

| Limit | Value |
| --- | --- |
| Source files | One at a time, up to 15 MiB each |
| Decoded image size | 12 megapixels and 5,000 pixels on either side |
| Comparison previews | 960 pixels on the long edge, displayed with up to 200% zoom |
| Output dimensions | Browser-decoded dimensions, including camera orientation, within the limits above |

Processing requires Worker, WebAssembly, OffscreenCanvas and ImageBitmap support. The model operates at a lower resolution than the export. It can soften hair, fur, clear material, reflections and small details. Similar colors, clutter or several equally prominent subjects can cause artifacts or missed areas. The tool picks the main subject automatically. The PNG may be larger than the input, and peak memory depends on the image and browser. Mobile measurements below are browser emulation on desktop hardware.

## Hosting and privacy

| Asset | Raw bytes |
| --- | ---: |
| U²-Net-P ONNX weights | 4,574,861 |
| WASM backend runtime and JavaScript | 14,927,315 |
| WebGPU JSPI backend runtime and JavaScript | 18,042,884 |
| Model plus WASM backend | 19,502,176 |
| Model plus WebGPU backend | 22,617,745 |

The largest file is 17,920,659 bytes, below the 25 MiB Cloudflare Workers limit per static asset. The build stages only the selected runtime distributions. Versioned files have one-year immutable caching. Wrangler serves the model as `application/octet-stream`, WASM as `application/wasm` and MJS as JavaScript. All requests use the same origin, so no cross-origin asset permissions or site-wide header changes are needed. This setup requires no R2 bucket, API, paid inference service or additional hosting plan. Cloudflare documents static asset requests as free and unlimited under its current rules. [Cloudflare limits and billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [Static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)

The model and runtime are downloaded only after the user starts processing. Source images, filenames, masks, replacement images and generated PNGs stay within the browser. The workspace and result use the established privacy mask. The existing legal statements already distinguish file processing from ordinary site asset requests. AdSense verification, publisher ID, ads.txt, ad activation and consent configuration were kept as configured.

## SEO and platform integration

The shared catalog metadata supplies the canonical URL, Open Graph and Twitter metadata, and the page title “Free AI Background Remover – Transparent PNG | iUseDaily”. The H1 is “Free AI Image Background Remover”. The route uses existing breadcrumb and WebApplication markup, ten FAQs, educational content and related links to Image Compressor, Image Resizer, Image Cropper, Image Converter, Image Rotator and Image to PDF.

The registry drives All Tools, Image Tools, category and global search, links and sitemap. The verified counts moved from 31 to 32 tools, six to seven Image tools, and 59 to 60 sitemap URLs. Organizer and AI preview pages keep their existing release configuration.

## Files

| Paths | Purpose |
| --- | --- |
| `app/tools/image/background-remover/` | Route, layout, metadata content, comparison, customization and downloads |
| `src/components/tools/processors/image/background-remover/` | Limits, validation, worker lifecycle, inference, alpha mask and PNG composition |
| `src/components/tools/processors/image/raster-input.ts`, `src/components/tools/processors/pdf/image-input.ts` | Raster validation shared with the existing PDF converter |
| `app/config/tools.ts`, `app/config/tool-editorial.ts`, `app/lib/tool-search.ts` | Registry, metadata, guidance and search terms |
| `app/config/category-content.ts`, `app/(marketing)/categories/[slug]/category-content.ts` | Image category copy and product use case |
| `app/components/tool-detail/related-tools.tsx`, `app/components/tool-detail/tool-page-layout.tsx` | Registry-selected related tools for the new route |
| `public/background-remover/`, `public/_headers` | Versioned model, attribution, notices and asset caching |
| `scripts/prepare-background-runtime.mjs`, `scripts/build-static.mjs`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.gitignore` | Runtime pin and static build staging |
| `scripts/background-remover.test.mjs` | Model digest, license presence, alpha, filename, layout and search regressions |

## Verification and performance

### Automated and browser verification

- `pnpm lint`, `pnpm test` and `pnpm build:cloudflare` passed. The test command ran 40 existing processor audits and 43 Node tests, including five new regression tests. The Cloudflare build completed TypeScript checking and generated 66 static pages.
- `pnpm smoke http://127.0.0.1:8787 --static` verified 60 public routes and canonicals, discovery, release gates, 404s, branding and the PDF.js worker. A clean Turbopack development copy also produced a transparent PNG.
- Chrome 158.0.8127.108 ran the full UI suite on the Wrangler export. Coverage included a portrait with a complex background, an animal, a synthetic product on white, transparent input, JPEG, PNG, WebP, EXIF rotation, a 9 MP image, oversized and corrupt uploads, an unsupported format, drag-and-drop, clipboard paste, repeat processing, cancel, download failure and retry, and forced WebGPU initialization failure followed by WASM. Product, portrait and landscape output dimensions were verified.
- Downloads were reopened as actual PNGs. Pixel sampling and alpha histograms verified fully transparent pixels, partial alpha and opaque foreground. The suite checked that transparent pixels contained no checkerboard color. It also checked white, black, brand blue, custom color and replacement-image PNGs, and confirmed that downloading a customized image left the transparent PNG intact.
- The comparison slider changed with the keyboard, and zoom and reset worked. WebKit 27.2 emulating an iPhone and Chrome emulating a Pixel completed touch-oriented selection, dark-mode comparison and download with no horizontal overflow. Native Safari 27.2 and native Firefox 161.0 both generated and decoded a valid 512 × 512 PNG, with alpha 0 at the sampled background and 255 at the sampled foreground. Both native runs selected the JSPI WebGPU build.
- The desktop tool test observed 67 same-origin HTTP requests, zero request bodies, zero third-party requests and zero runtime errors. The model, runtime and worker were absent from initial requests and from the homepage, category, guides, legal, PDF and text routes under test. The category and All Tools search both found the new entry.
- Photographic fixtures were the scikit-image NASA astronaut portrait and CC0 cat image. Product, background and high-resolution fixtures were generated locally. [Fixture provenance and licenses](https://scikit-image.org/docs/stable/api/skimage.data.html)

### Measurements

These single-run measurements use an Apple M5 Mac and the local Wrangler export. Inference timings start at the processing action and end at the visible result. They include local downloads and initialization on cold runs. Mobile entries measure browser emulation on the Mac. They do not measure physical phones or public-network transfer.

| Measurement | Observed |
| --- | ---: |
| Initial route JavaScript bundle | 26,801 decoded bytes, 9,480 transfer bytes |
| All initial JavaScript, including shared and prefetched chunks | 199,584 transfer bytes across 20 resources |
| Worker code on first processing action | 5,436 decoded bytes, 2,721 transfer bytes |
| Initial cumulative layout shift | 0.0052 |
| Chrome WebGPU first portrait, 512 × 512 JPEG | 816 ms |
| Chrome WASM with GPU runtime blocked, 512 × 512 portrait | 1,885 ms |
| Chrome WebGPU repeat run, 451 × 300 WebP animal | 248 ms |
| Chrome WebGPU repeat run, 480 × 640 synthetic product | 235 ms |
| Chrome WebGPU repeat run, 3,000 × 3,000 synthetic product | 254 ms |
| Native Safari 27.2 portrait | 8,715 ms |
| Native Firefox 161.0 portrait | 1,703 ms |
| WebKit iPhone emulation, 390-px viewport | 1,370 ms |
| Chrome Pixel emulation, 412-px viewport | 849 ms |

The 512 × 512 Chrome JPEG portrait generated a 350,521-byte PNG. It contained 110,159 fully transparent pixels, 18,392 partially transparent pixels and 133,593 fully opaque pixels. The 9 MP result retained the full 3,000 × 3,000 dimensions. The static page loaded 2 stylesheet resources. Peak browser memory and real-device timings were outside this run.

## Deployment

Install with `pnpm install --frozen-lockfile`, then run `pnpm lint`, `pnpm test` and `pnpm build:cloudflare`. The build writes the model, runtime assets and licenses to `out/background-remover/` along with the rest of the static site. To preview the export locally, run `pnpm exec wrangler dev --ip 127.0.0.1 --port 8787` and open `/tools/image/background-remover`. Follow the existing Cloudflare Workers release process with the generated `out/` files when ready. No deployment was performed.
