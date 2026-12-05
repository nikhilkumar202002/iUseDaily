# Excel & CSV Data Cleaner — Implementation Report

Route: `/tools/data/excel-csv-cleaner` · Category: Data Tools · Date: 2026-12-06

## Existing architecture findings

The tool was already implemented in commits `a07f463`–`44b93b5` before this pass:

- `app/tools/data/excel-csv-cleaner/page.tsx` — workspace (import, profile, worksheet table, clean/transform, validation, compare, history, export).
- `src/components/tools/processors/tabular/` — `delimited.ts` (RFC 4180 parser, delimiter detection, formula-safe CSV encoder, limits), `xlsx.ts` (ZIP central-directory validation, CRC checks, macro/external-link/DTD rejection, SheetJS read with `cellFormula: false`), `cleaner.ts` (profiling, operations, validation, comparison), `worker.ts` + `browser.ts` (Web Worker execution with timeouts and abort).
- Shared UI in `app/components/tools/business/` (paginated `DataTable`, `TableImporter`, `LocalPresets`, controls).

## Changes in this pass

| Change | Files |
| --- | --- |
| Row-level validation summary (rows with failures, columns and rules per row) | `app/tools/data/excel-csv-cleaner/page.tsx` |
| Built-in cleaning recipes: Customer contact cleanup, Employee data validation, Product catalogue cleanup, Sales report cleanup, Email list formatting. Recipes are built from detected column types and header names, previewed before applying, and stored as separate undoable history steps. Validation rules are resolved by header name after columns are removed. | `cleaner.ts` (`buildRecipe`, `resolveRecipeRules`), `page.tsx` |
| `runOperations` now returns per-step `changed`/`failed` counts and their sums | `cleaner.ts` |
| Type inference: `+` country-code digit strings (e.g. `+919876543210`) are no longer inferred as Number | `cleaner.ts` |
| Clearer copy: email checks do not confirm a mailbox exists; phone checks do not confirm a number is active | `page.tsx` |
| Layout fix: the file-size hint overlapped the loaded-file line because `FileUpload`'s `h-full` filled the stretched grid column | `app/components/tools/business/table-importer.tsx` |

## Completed features (verified)

- Import: XLSX (up to 16 worksheets), CSV, TSV, pasted tables; worksheet and header-row selection; delimiter detection and override; BOM removal; strict UTF-8; quoted fields with embedded line breaks; uneven rows padded and reported; malformed quotes rejected with the record number.
- Overview: rows, columns, duplicates, missing values, blank rows, empty columns, invalid cells, file size, per-column inferred type with user override. Leading-zero values are never inferred as numbers.
- Cleaning, transformation, validation, comparison, history (undo/redo/reset by replay from the original, capped at 20 steps), presets (save/load/rename/duplicate/delete/import/export JSON, configuration only), export (XLSX, CSV with selectable delimiter, TSV, JSON, cleaning report; all/filtered/selected scope; custom filename).
- Safety: no formulas or macros executed; CSV/TSV cells beginning with `= + - @`, tab or CR are prefixed with `'`; XLSX cells are written as string cells; custom regular expressions run in a worker with an 800 ms timeout and are limited to 120 characters.

## Tested processing limits

5 MiB file, 10,000 data rows, 80 columns, 240,000 cells, 16,384 characters per cell, 24 MiB expanded XLSX, 180 ZIP entries. These are enforced by code and covered by parser tests; very large real-world workbooks near the limits were not timed in this pass.

## Tests

- `scripts/business-data-tools.test.mjs`: CSV/TSV parsing (Unicode, BOM, quoted line breaks, uneven rows, malformed quotes, formula protection), XLSX round trip and corrupt-file rejection, ambiguous dates, duplicate keep-last, non-unique comparison keys, **new:** recipes (per-step counts, column removal, rule resolution, SKU dedupe, phone type inference, missing email column).
- Browser (Chrome, static export, 1440 px): imported a CSV with duplicates, blank row, quoted multi-line cell and a quoted `=HYPERLINK(...)` value; applied the Customer contact recipe (5 → 3 rows); ran validation and saw the row summary; undo/redo; exported CSV (leading zeros `00123` kept, formula prefixed with `'`) and XLSX.

## Remaining limitations

- Export contains the selected worksheet only; other worksheets, styles and cell types are not preserved.
- Pagination (20 rows per page) is used instead of row virtualization.
- Type overrides annotate the profile; values change only through the Convert operation.
- Phone formats: International (E.164 shape), India and US/Canada only.
