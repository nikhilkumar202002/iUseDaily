# iUseDaily category inner page redesign

## Existing category pages

The five pages shared a compact directory and valid search metadata, but the tools were difficult to scan or narrow down. Each category had one workflow example and one FAQ. Breadcrumbs only offered a link back to the listing, and related categories did not show their size or what tasks they covered.

## Design and implementation

- The five existing routes use one statically generated Server Component template. A category-specific configuration supplies the hero, theme, overview, practical examples, workflow, privacy explanation and FAQs. Existing catalog entries supply tool names, descriptions, links and counts.
- Each category has a compact two-column desktop hero with an original inline SVG, local-processing indicators and a direct jump to the directory. The illustration is hidden on narrow layouts to keep tools close to the top of the page. Accent colors use separate light and dark surfaces and foregrounds.
- The directory uses full-card semantic links, distinct tool icons, a visible action and a one-, two- or three-column layout. Category search is the only new client-side interaction. It filters the rendered cards immediately, announces the result count, and supports Escape and a clear button. Search state stays local to the page.
- The editorial sections explain practical uses and limits for the available tools. Existing guides are ranked by their relationships to the category’s tool routes. Guide cards include reading time, and the category links at the end use their own themes and live tool counts.
- FAQs use native disclosures. The questions and answers are included in the static HTML. Keyboard focus, touch targets, responsive type, decorative icon semantics and reduced-motion behavior were checked.

| Category | Tools | Accent | Content emphasis |
| --- | ---: | --- | --- |
| PDF | 8 | Red | Document assembly, extraction, application uploads and review of output limits |
| Image | 6 | Blue | Cropping, dimensions, export formats and image optimization |
| Text | 6 | Violet | Counts, editing, deduplication and version comparison |
| Calculators | 7 | Emerald | Percentages, pricing, tax assumptions, estimated repayments and dates |
| Everyday | 4 | Amber | QR code publishing, password hygiene and time-zone conversions |

## SEO and AdSense

Each category keeps its existing route and canonical URL, with a unique H1, title, description and Open Graph metadata. The visible breadcrumb and the single BreadcrumbList schema both follow Home → Categories → current category. CollectionPage structured data includes the same tools as the directory. The sitemap retains 59 URLs. The homepage, category listing, global navigation, footer, guide articles, legal pages and individual tool interfaces are outside the redesign.

The five redesigned pages load no AdSense script, ad containers or placeholders. The homepage verification script and the authorized seller record in ads.txt were verified in the export. No deployment or account changes were made.

## Validation

- Chromium passed 25 route, viewport and theme combinations at 320, 390, 768 and 1440 pixels. Checked directory counts and column counts, no horizontal overflow, case-insensitive search, empty states, clear and Escape behavior, keyboard FAQ toggles and the exclusion of the active category from the related categories.
- Ran axe’s WCAG A and AA rules in 20 desktop and mobile states, including light and dark themes. No violations were reported in those states. Inspected PDF screenshots at desktop light and mobile dark sizes.
- Verified all 31 directory tool links and all displayed guide links returned HTTP 200. Confirmed each category had one H1, five FAQ disclosures in the prerendered HTML, one canonical URL, an Open Graph URL, one breadcrumb schema and no noindex directive.
- `pnpm lint`, `pnpm test` and `pnpm build:cloudflare` passed. The test command executed 40 processor assertions and 33 Node tests. Local Wrangler smoke verified 59 public routes and discovery metadata.

## Mobile performance

One cold Lighthouse 13.7.0 mobile run per route against the Cloudflare export served by local Wrangler. These are local lab measurements.

| Category | Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| PDF | 100 | 100 | 100 | 100 | 0.91 s | 4.0 ms | 0 |
| Image | 100 | 100 | 100 | 100 | 0.91 s | 4.0 ms | 0 |
| Text | 100 | 100 | 100 | 100 | 0.91 s | 3.5 ms | 0 |
| Calculators | 100 | 100 | 100 | 100 | 0.91 s | 4.5 ms | 0 |
| Everyday | 100 | 100 | 100 | 100 | 0.91 s | 2.5 ms | 0 |

## Files changed

- `app/(marketing)/categories/[slug]/page.tsx` resolves the five routes and supplies static metadata.
- `app/(marketing)/categories/[slug]/category-page-template.tsx` renders the shared hero, directory cards, editorial content and cross-links.
- `app/(marketing)/categories/[slug]/category-content.ts` defines inner-page themes and copy. The existing listing continues to use its original data.
- `app/(marketing)/categories/[slug]/category-directory.tsx` handles the directory search and state.
- `app/(marketing)/categories/[slug]/category-illustration.tsx` contains the five decorative SVG illustrations.
- `CATEGORY_UI_REDESIGN_REPORT.md` records the implementation and checks.

## Remaining limitations

The browser checks and automated accessibility scans cover the documented states. Physical-device and screen-reader testing, and production performance after deployment, remain unverified.
