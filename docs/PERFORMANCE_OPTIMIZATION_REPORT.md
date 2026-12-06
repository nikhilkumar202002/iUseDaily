# iUseDaily mobile performance optimization

Measured on 5 December 2026. Scope covers the existing Next.js App Router site and its Cloudflare static export. Changes are local.

## Baseline and diagnosis

The supplied PageSpeed Insights mobile run scored 73, with FCP and LCP at 4.2 s, Speed Index at 5.5 s, TBT at 40 ms and CLS at 0. The supplied desktop score was 98 with FCP and LCP at 0.2 s. A separate Lighthouse 13.7.0 run against the live URL from this environment reported mobile performance 100, FCP and LCP at 1.1 s, Speed Index at 1.7 s, TBT at 10 ms and CLS at 0. The live sample did not reproduce the original 4.2 s timing. The comparison below uses baseline and optimized static exports served by local Wrangler with the same Lighthouse setup.

- **LCP and critical chain.** Lighthouse identified the blue text inside `h1#home-title` as the LCP candidate in the baseline. The local trace showed the document followed by two render-blocking stylesheets. The larger stylesheet included Tailwind rules for tools and other routes. The hero heading and search are in the initial HTML. Their visibility does not depend on React hydration or an image request. [How to interpret LCP subparts](https://web.dev/articles/optimize-lcp/)
- **Geist and rendering.** Geist is self-hosted by Next.js. The Latin variable sans font is preloaded, font display uses the existing swap behavior, and Geist Mono is not preloaded. Lighthouse did not flag font display. Kept the font configuration and initial typography.
- **Above- and below-the-fold JavaScript.** The homepage is already a Server Component. Its content links previously used a hydrated link wrapper even though they already navigated to separate documents. Next.js and React accounted for most first-party homepage JavaScript. The legacy audit also identified compatibility code in a framework runtime chunk. The separately emitted legacy `nomodule` script was not fetched by the test browser. Kept Next’s compatibility code and browser targets.
- **Images and third parties.** The live trace fetched an 86 KiB WebP logo and a 123 KiB PNG favicon. Lucide icons are lightweight inline SVG without a separate image request. Google’s AdSense verification tag asynchronously loaded Google-managed code. The live trace also showed a Cloudflare Insights beacon injected outside the application. Those dependencies were included in Lighthouse runs and left in place. Dashboard-managed behavior and consent remain outside this code change.

## Changes implemented

- Registered separate Tailwind source sets for public pages, the tools section and the development Organizer. Public HTML now loads one render-blocking stylesheet and carries no utility rules exclusive to the tool interfaces or Organizer. Tool and Organizer stylesheets include the shell variants so breakpoint behavior remains consistent. No critical stylesheet was deferred.
- Used native links for homepage content, matching the existing full-document navigation that isolates the AdSense verification script. The header, mobile navigation, theme toggle and actual tool controls retain their existing interactivity. Below-the-fold copy and links stay in the initial markup.
- Added 352- and 600-pixel WebP variants for each logo theme, with responsive selection, explicit intrinsic dimensions and content-hashed URLs. Standard image elements serve the already optimized variants without hydrating the Next.js Image wrapper. Added a smaller browser favicon and kept the original organization logo. The public social preview references the existing full-resolution WebP because the previous PNG had already been removed from the working tree.
- Moved PDF parsing and encryption, archive generation and the secondary image compressor into their existing async operation paths. PDF.js was already dynamically loaded and keeps its on-site worker. Selecting files can start parser loading. Batch operations can load the ZIP module on first use. No tool UI or processing algorithm changed.
- Configured Cloudflare `/_next/static/*` assets for one-year immutable caching. Local HTTP responses confirmed that the HTML, `ads.txt`, `robots.txt`, `sitemap.xml` and the unversioned PDF.js worker still revalidate. A conditional homepage request returned 304. [Cloudflare static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)
- Kept the async AdSense script URL, publisher ID, anonymous CORS attribute, route scope and `ads.txt` entry unchanged. No ad or analytics activation, consent changes, or automatic deployment was introduced.

## Measured comparison

Mobile values are medians of three alternating cold Lighthouse runs per build. Desktop values are one cold run per build. All used Lighthouse 13.7.0 and Chrome 158 on the same host. The mobile audit used Lighthouse’s default simulated throttling. Both exports were served over local Wrangler HTTP, with third-party requests allowed. Measures include the preserved AdSense integration and do not predict production PageSpeed Insights or Chrome UX Report results.

| Homepage metric | Mobile baseline | Mobile optimized | Desktop baseline | Desktop optimized |
| --- | ---: | ---: | ---: | ---: |
| Lighthouse performance | 100 | 100 | 100 | 100 |
| FCP | 1.21 s | 0.91 s | 0.33 s | 0.25 s |
| LCP | 1.21 s | 0.91 s | 0.33 s | 0.25 s |
| Speed Index | 2.17 s | 1.84 s | 0.47 s | 0.42 s |
| Total Blocking Time | 9.5 ms | 5 ms | 0 ms | 0 ms |
| CLS | 0 | 0 | 0 | 0 |

Mobile median FCP and LCP improved by about 0.30 seconds (25%) within this lab comparison. Accessibility and SEO scored 100 on both builds. Local Best Practices scored 77 for both under this environment’s third-party cookie and browser-inspector findings. These are separate from the submitted PSI results.

| First-party cold-load request payload | Baseline | Optimized |
| --- | ---: | ---: |
| Homepage render-blocking CSS, decoded | 113.0 KiB in 2 files | 43.0 KiB in 1 file |
| Homepage CSS transfer body | 17.7 KiB | 8.4 KiB |
| Homepage JavaScript transfer body | 147.3 KiB in 10 files | 142.4 KiB in 9 files |
| Visible mobile logo transfer in Lighthouse | 85.5 KiB | 15.9 KiB |
| Favicon transfer in Lighthouse | 122.9 KiB | 8.3 KiB |
| Total first-party homepage transfer in matched mobile traces | 440.6 KiB | 241.5 KiB |

The CSS and JavaScript body figures use Chromium Resource Timing and exclude response headers. Logo, favicon and first-party totals use Lighthouse network transfer sizes. Resource Timing samples used a new browser context per route and blocked external requests to isolate application startup.

| Initial tool-route JavaScript transfer body | Baseline | Optimized | Reduction |
| --- | ---: | ---: | ---: |
| Merge PDF | 348.7 KiB | 178.2 KiB | 49% |
| Protect PDF | 359.6 KiB | 181.5 KiB | 50% |
| PDF to Image | 387.0 KiB | 182.9 KiB | 53% |
| Compress Image | 233.8 KiB | 181.7 KiB | 22% |
| Convert Image | 234.6 KiB | 182.6 KiB | 22% |

The separate tool stylesheet adds about 1.9 KiB of compressed CSS on these tool routes. This preserves shared utility and breakpoint ordering while removing tool rules from the homepage’s blocking CSS. The measured startup savings defer some bytes and initialization until the visitor uses the relevant tool.

## Validation and remaining issues

- `pnpm lint`, `pnpm test` and `pnpm build:cloudflare` passed. The test command ran 40 processor checks and 33 Node tests. The standard Next.js build also completed and reported the existing Turbopack warnings for Organizer note-editor CSS. Local Wrangler smoke verified 59 indexable routes, canonical metadata, preview and 404 behavior, verification and discovery files, branding assets and PDF.js worker consistency.
- Compared computed styles on 14 representative routes in mobile light, mobile dark and desktop light modes. Shared layout, colors, typography and breakpoints matched. The smaller responsive logo changed some footer heights by less than a quarter of a CSS pixel. Verified theme switching, mobile menu keyboard controls, desktop navigation across route families, and a new document when navigating from the homepage to a tool.
- Exercised all 31 tool routes in Chromium using synthetic inputs, including PDF merge, rotate, extract and encrypt workflows, image outputs, text transformations, calculators, QR output and password tools. Browser tests also checked mobile fit and expected local processing.
- Compared the AdSense script markup with the baseline and confirmed one unchanged matching tag. Verified that the exported `ads.txt`, `robots.txt` and `sitemap.xml` match the baseline byte for byte.
- The preserved AdSense loader and its child requests remain a substantial part of total transfer. Their response timing and caching, Cloudflare’s production rules, edge distance and device variability can affect live PSI. Recheck the reported URL after a reviewed deployment, then use production field data to assess whether the mobile score stays at or above 90.

No production deployment was performed.
