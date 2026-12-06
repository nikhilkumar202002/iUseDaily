# Instant Business Document Generator — Implementation Report

Route: `/tools/business/document-generator` · Category: Business Tools · Date: 2026-12-06

## Existing architecture findings

Implemented before this pass in `app/tools/business/document-generator/page.tsx`, `src/components/tools/processors/business/document.ts` (Zod schemas, BigInt minor-unit calculation engine, currency formatting) and `document-pdf.ts` (pdf-lib renderer with embedded, subset Noto Sans and Noto Sans Devanagari fonts, SIL OFL 1.1). The live preview renders the generated PDF with PDF.js, so the preview and the download are the same file.

## Changes in this pass

| Change | Files |
| --- | --- |
| **Bug fix:** PDF generation threw `regeneratorRuntime is not defined` whenever document text contained Devanagari, because `@pdf-lib/fontkit`'s Indic shaper uses a generator compiled for a global runtime. `regenerator-runtime` (MIT) is now loaded inside the lazy PDF chunk before fontkit. It sets `globalThis.regeneratorRuntime` without `eval`/`Function`. This also affects Barcode & Label Studio PDFs. | `src/components/tools/processors/business/pdf.ts`, `regenerator-runtime.d.ts`, `package.json` |
| Item table on A4 and US Letter now has separate **Qty, Unit price, Tax and Amount** columns (right-aligned). A5 keeps the compact three-column layout. | `document-pdf.ts` |
| Per-line discounts are shown under the item (`Discount 10%` or the fixed amount) | `document.ts`, `document-pdf.ts` |
| Unit prices are formatted with the currency (`USD 12.50`). Prices with more decimals than the currency allows are shown exactly, not rounded. | `document.ts` |
| Rows of up to eight lines are kept together across page breaks (previously a row could leave a single orphaned line on the next page) | `document-pdf.ts` |
| Numbering note: local numbers are not checked for uniqueness or issued from a legally sequential register | `page.tsx` |

## Completed features (verified)

- Seven document types with type-specific fields (due date, validity date, PO reference, payment and delivery terms, receipt payment fields).
- Company, customer, details and items sections; logo and signature images (PNG/JPEG/WebP, ≤ 2 MiB, ≤ 8 MP, downscaled); copy billing to shipping; add, remove, duplicate and reorder items with keyboard-accessible buttons; CSV/TSV item import.
- Calculation order (documented in the UI and tested): quantity × unit price → line discount → document discount allocated pro rata across lines → tax (exclusive adds; inclusive extracts, so tax is never applied twice) → shipping/charges → rounding → grand total → amount paid → balance due. GST, VAT, Sales tax, Custom, CGST + SGST (split with exact remainder) and IGST labels. Nine currencies; formatting only, no conversion.
- Minimal, Modern and Corporate templates; brand colour with automatic heading ink for contrast; logo and signature placement; footer; visible codes/tax/payment toggles; A4, A5 and US Letter.
- Multipage output: repeated table header and running title, page numbers, totals block kept together, terms and signature flowing to new pages.
- Opt-in local company profile and drafts (save/load/rename/duplicate/delete, JSON import/export), editable JSON export/import, reset with confirmation.

## Tests

- Unit: all seven types produce valid PDFs; 1, 10, 30 and 100 items paginate to 1, 2, 4 and 10 pages (100 items was 12 pages before the column layout change); exact totals for inclusive pricing with line and document discounts, shipping and rounding; CGST/SGST split sums; all nine currencies; discount above 100% rejected. **New:** unit-price formatting, line discount amounts, single-page output on A4, A5 and US Letter.
- Visual inspection of rendered pages: A4 Modern with 30 Devanagari/Latin items (4 pages), A5 Corporate with 10 items (4 pages), US Letter delivery note.
- Browser (Chrome, static export): entered company and a Devanagari item; live line total `USD 235.41`; PDF generated and downloaded in the browser (`%PDF`); canvas preview rendered; switching to Quotation hides Due date and shows Validity date.

## Remaining limitations

- Font coverage: Latin and Devanagari. Other scripts are replaced with `?` in the PDF.
- Documents do not claim tax, invoicing or e-invoicing compliance. Users confirm rates, place of supply and numbering.
- Print uses the browser's PDF viewer via "Open print preview"; there is no in-page print dialog.
