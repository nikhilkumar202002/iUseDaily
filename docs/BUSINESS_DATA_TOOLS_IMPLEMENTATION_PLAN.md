# Business & Data Tools — Implementation Plan and Tracker

Last updated: 2026-12-06

## Phase 1 — Repository investigation

Findings at the start of this pass (working tree clean, branch `main`, HEAD `44b93b5`):

- A first implementation of all three tools already existed in commits `a07f463` → `44b93b5`:
  - `app/tools/data/excel-csv-cleaner/` (workspace, content, layout)
  - `app/tools/business/document-generator/`
  - `app/tools/business/barcode-label-studio/`
  - Shared UI in `app/components/tools/business/` (controls, data table, table importer, local presets, PDF preview, image field)
  - Processors in `src/components/tools/processors/tabular/` and `src/components/tools/processors/business/`
  - Category registration (`Data`, `Business`) in `app/config/tools.ts` and `app/config/expansion-categories.ts`
  - Tests in `scripts/business-data-tools.test.mjs`
- Baseline counts (computed from the registry at `14b4eae`, before the expansion): **33 tools, 5 categories, 61 sitemap URLs**.
- Current counts (registry at HEAD): **36 tools, 7 categories, 66 sitemap URLs**.
- Baseline checks at HEAD: `pnpm lint` passes, `tsc --noEmit` passes, `pnpm test` 56/56 passes.
- Dependencies already in place: `xlsx` (SheetJS CE 0.20.3, Apache-2.0, CDN tarball), `jsbarcode` 3.12.3 (MIT), `qrcode` (MIT), `pdf-lib` (MIT), `@pdf-lib/fontkit` (MIT), `jszip` (MIT/GPLv3 dual — used under MIT), `pdfjs-dist` (Apache-2.0), `zod` (MIT). Fonts: Noto Sans and Noto Sans Devanagari (SIL OFL 1.1, `public/business-fonts/OFL.txt`).
- Not used / not needed: ExcelJS, Papa Parse (own RFC 4180 parser exists), TanStack Table/Virtual (paginated table at 20 rows/page), Decimal.js (BigInt minor units), React PDF, bwip-js.

## Gap analysis against the specification

| Area | Gap | Action |
| --- | --- | --- |
| Data Cleaner | Validation shows highlighted cells only, no row-level summary | Add row-level error summary table |
| Data Cleaner | No built-in example presets (Customer Contact Cleanup, etc.) | Add type-aware cleaning recipes, previewed before applying |
| Document Generator | Item table has 3 columns; unit price and tax are buried in the description cell | Add Qty / Unit price / Tax / Amount columns on wide pages (A4, Letter); keep compact layout for A5 |
| Document Generator | Numbering disclaimer not explicit | State that local numbers are not globally unique or legally sequential |
| Barcode Studio | Sheet summary lacks remaining/unused positions | Show unused positions on the last sheet and total labels |
| Barcode Studio | Duplicate SKUs/barcode values not flagged in bulk results | Add duplicate warnings per row |
| Barcode Studio | Sample template is CSV only | Add an XLSX sample template |
| Barcode Studio | No independent decoder verification | Add dev-only decoder test (`@zxing/library`) on generated label geometry |
| Categories | Data/Business category content thinner than existing categories | Expand use cases, steps and FAQs |
| Legal | Privacy policy and Cookie policy describe only PDF/image tools and theme storage | Factual updates for spreadsheets, business documents and opt-in local storage |
| Legal | Disclaimer lacks business document / barcode statements | Add factual limitation paragraph |

## Checklist

### Phase 1 — Investigation
- [x] Read AGENTS.md, inspect structure, git status, package.json
- [x] Identify reusable components and processors
- [x] Record baseline counts and test results
- [x] Create this plan

### Phase 2 — Shared data architecture
- [x] Spreadsheet/CSV import (worker, XLSX archive hardening, limits) — pre-existing, reviewed
- [x] Paginated data table, local presets, filename sanitizer, object-URL cleanup — pre-existing, reviewed

### Phase 3 — Excel & CSV Data Cleaner
- [x] Import, profiling, cleaning, transforms, compare, history, presets, export — pre-existing, reviewed
- [x] Row-level validation summary
- [x] Built-in cleaning recipes
- [x] Tests for new behaviour

### Phase 4 — Business Document Generator
- [x] Schemas, BigInt calculation engine, templates, multipage PDF, drafts, JSON — pre-existing, reviewed
- [x] Multi-column item table on wide pages
- [x] Numbering disclaimer
- [x] Tests updated

### Phase 5 — Barcode & Label Studio
- [x] Encoders, validation, label layout, sheets, PDF/PNG/SVG/ZIP — pre-existing, reviewed
- [x] Unused-position summary
- [x] Duplicate SKU/value warnings
- [x] XLSX sample template
- [x] Independent decoder tests

### Phase 6 — Platform integration
- [x] Registry, routes, search keywords, sitemap, structured data — pre-existing, reviewed
- [x] Expanded category content
- [x] Privacy, cookie and disclaimer factual updates

### Phase 7 — QA
- [x] Lint, typecheck, tests
- [x] `pnpm build:cloudflare`
- [x] Static export route checks, sitemap, AdSense/ads.txt checks
- [x] Bundle isolation check
- [x] Browser checks against static export (Chrome; physical printing, Safari/Firefox and real devices outstanding)
- [x] Reports
