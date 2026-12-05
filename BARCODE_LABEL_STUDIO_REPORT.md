# Smart Barcode & Label Studio — Implementation Report

Route: `/tools/business/barcode-label-studio` · Category: Business Tools · Date: 2026-12-06

## Existing architecture findings

Implemented before this pass in `app/tools/business/barcode-label-studio/page.tsx`, `src/components/tools/processors/business/barcode.ts` (validation, check digits, JsBarcode module extraction, QR via `qrcode`, millimetre label layout, sheet planning) and `label-export.ts` (SVG, PNG with pHYs DPI, vector PDF via pdf-lib, ZIP via JSZip). Bars are drawn as vector rectangles from the encoded module pattern, so symbols are never stretched. Quiet zones are at least 10 modules (11 for EAN-13/UPC-A, 4 for QR), and ITF-14 includes bearer bars.

## Changes in this pass

| Change | Files |
| --- | --- |
| Sheet plan now reports total labels, used positions skipped before the start position, and empty positions left on the last page | `barcode.ts` (`planSheet`), `page.tsx` |
| Bulk results flag duplicate SKUs and duplicate barcode values with the other row numbers (labels are still generated; ZIP filenames remain unique) | `page.tsx` |
| Sample template available as XLSX as well as CSV, with three rows covering Code 128, EAN-13 and QR | `page.tsx` |
| Independent decoder verification: label geometry is rasterized and decoded with ZXing (`@zxing/library`, MIT, dev dependency only) | `scripts/business-data-tools.test.mjs`, `package.json` |
| Devanagari text in label PDFs works after the `regenerator-runtime` fix (see the Document Generator report) | `pdf.ts` |

## Completed features (verified)

- Formats: Code 128, Code 39, EAN-13, EAN-8, UPC-A, ITF-14, QR Code, with character-set, length and check-digit validation. Optional check-digit completion; invalid identifiers are rejected, never altered.
- Single and bulk modes; XLSX/CSV/TSV/paste import with column mapping for all eleven fields; manual entry; row-level errors; valid rows continue when others fail; batches of up to 250 products and 1,000 printed labels.
- Structured label designer: seven templates, size presets plus custom (mm or inches), field toggles, font size, bold, alignment, spacing, symbol placement, colours with a 4.5:1 minimum contrast, optional logo and secondary QR, scanner-reliability warnings.
- Sheets: A4, A5, US Letter, custom, single label and continuous roll; margins, gaps, rows and columns (automatic or fixed), starting position; grid fit validation.
- Exports: printable vector PDF, SVG (physical mm size), PNG at 150/203/300/600 DPI with embedded DPI, bulk PNG/SVG ZIP with sanitized, de-duplicated flat filenames (no paths), CSV generation report. Failed rows are excluded from success counts.
- Label presets: settings only; catalogue data and logos are not stored.

## Tests

- Unit: all seven encoders; check-digit completion and rejection; physical dimensions (60 × 40 mm → 709 × 472 px at 300 DPI); XML escaping in SVG; sheet pagination around a start position; PDF page size; ZIP duplicate-SKU naming and failed-row exclusion. **New:** skipped/empty position accounting.
- **New, independent decoding:** every format (plus a Code 128 value with spaces and a QR value with `|`) is rasterized from the generated label shapes at 4 px/module and decoded by ZXing to the exact input value and the expected symbology. A completed EAN-13 check digit decodes to `4006381333931`.
- Browser (Chrome, static export): live preview; single PDF, SVG (`60mm × 40mm`) and PNG (709 × 472) downloads; invalid EAN-13 check digit rejected; downloaded the XLSX sample, imported it, generated 3 of 3 labels with mixed formats; sheet plan `3 × 6 · 18 per sheet · 4 labels on 1 page · 14 empty positions`; bulk PNG ZIP with `SKU-001.png` and `SKU-002.png`.

## Remaining limitations

- Physical printing and scanning were **not** tested. Decoder tests use ideal rasterized geometry, not printed media.
- Generating a barcode does not register a GTIN or assign a GS1 identifier. The shipping-reference template is not a courier label, and templates do not confirm regulatory labelling compliance.
- PNG text uses the browser's Arial/sans-serif; PDF text uses the embedded Noto fonts, so text metrics can differ slightly between PNG and PDF.
