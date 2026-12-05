import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import { categories, tools } from "../app/config/tools.ts";
import { indexableRoutes } from "../app/config/public-routes.ts";
import { findTools } from "../app/lib/tool-search.ts";
import { parseDelimited, encodeDelimited } from "../src/components/tools/processors/tabular/delimited.ts";
import { applyOperation, compareDatasets, makeDataset, profile, validationFailures } from "../src/components/tools/processors/tabular/cleaner.ts";
import { readXlsx, writeXlsx } from "../src/components/tools/processors/tabular/xlsx.ts";
import { blankDocument, blankItem, calculateDocument, currencies, documentIssue, documentTypes } from "../src/components/tools/processors/business/document.ts";
import { renderDocument } from "../src/components/tools/processors/business/document-pdf.ts";
import { baseLabel, baseSheet, blankProduct, encodeBarcode, makeLabel, planSheet, validateBarcode } from "../src/components/tools/processors/business/barcode.ts";
import { labelSvg, labelsPdf, labelsZip, rasterDimensions } from "../src/components/tools/processors/business/label-export.ts";
import { pointsPerMm } from "../src/components/tools/processors/business/pdf.ts";

const font = (family) => readFile(new URL(`../public/business-fonts/${family}-Regular.ttf`, import.meta.url));
const workbookMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const config = (kind, cols = [], input = "", output = "") => ({ kind, cols, input, output, ids: [] });
const example = {
  ...blankDocument,
  company: { ...blankDocument.company, name: "Café Business", address: "17 Test Lane" },
  items: [{ ...blankItem, name: "Consulting", quantity: "3", price: "0.10", tax: "10" }],
};
const examples = [
  ["Code 128", "LOT-001"], ["Code 39", "CODE-39"], ["EAN-13", "4006381333931"], ["EAN-8", "96385074"],
  ["UPC-A", "036000291452"], ["ITF-14", "10012345000017"], ["QR Code", "https://example.test/नमस्ते"],
];

test("CSV/TSV handles Unicode, quoted line breaks, BOM, uneven rows and formula protection", () => {
  const table = parseDelimited('\uFEFFSku,Name,Note\r\n0007,Café,"An ""example""\nline"\r\n0022,Tea\r\n');
  assert.deepEqual(table.rows[1], ["0007", "Café", 'An "example"\nline']);
  assert.equal(table.uneven, 1);
  assert.throws(() => parseDelimited('Name,SKU\n"Broken'), /opening quote/);
  assert.throws(() => parseDelimited("a,b\nfoo\0,a"), /UTF-8/);
  assert.equal(parseDelimited("SKU\tName\n001\tTea").delimiter, "\t");
  assert.match(encodeDelimited([[" =5+5", "+cmd", "-test", "@test", "001"]]), /"' =5\+5","'\+cmd","'-test","'@test","001"/);
});

test("XLSX round trips literal text and rejects corrupt or non-workbook bytes", async () => {
  const expected = [["Sku", "Formula"], ["0007", "=2+2"], ["0010", "+test"]];
  const file = await writeXlsx(expected);
  assert.equal(file.type, workbookMime);
  assert.deepEqual((await readXlsx(await file.arrayBuffer()))[0].rows, expected);
  await assert.rejects(readXlsx(new ArrayBuffer(40)), /standard XLSX/);
});

test("Data Cleaner retains originals, rejects ambiguous dates, and reports nonunique keys", () => {
  const left = makeDataset([["ID", "Date", "Email"], ["01", "03/04/2025", ""], ["01", "31/02/2025", "bad"], ["", "", ""], ["03", "", "a@example.test"]], 0);
  assert.equal(profile(left).blankRows, 1);
  assert.equal(validationFailures(left, { col: 2, kind: "Email syntax", input: "", output: "" }).length, 1);
  const dates = applyOperation(left, config("date", [1], "DD/MM/YYYY"));
  assert.equal(dates.data.rows[0].cells[1], "2025-04-03");
  assert.equal(dates.failed, 1);
  assert.equal(left.rows[0].cells[1], "03/04/2025");
  assert.equal(applyOperation(left, config("dedupe", [0], "last")).data.rows[0].id, 3);
  const right = makeDataset([["ID", "Date", "Email"], ["01", "03/04/2025", ""], ["04", "", ""], ["03", "", "b@example.test"]], 0);
  const statuses = compareDatasets(left, right, [0], [0]).map((row) => row.status);
  assert.deepEqual(statuses, ["Duplicate key", "Blank key", "Changed", "Missing from A"]);
});

test("Integer minor units handle tax, discounts, adjustments and all nine currencies", () => {
  assert.equal(calculateDocument(example).total, 33n);
  const doc = {
    ...example,
    items: [
      { ...blankItem, name: "Service", price: "110.00", tax: "10", discountMode: "Percent", discount: "10" },
      { ...blankItem, name: "Product", price: "50", tax: "0", discountMode: "Fixed", discount: "5" },
    ],
    accounting: { ...example.accounting, pricing: "Inclusive", discountMode: "Fixed", discount: "9", shipping: "5", rounding: "-0.01", paid: "100", taxMode: "CGST + SGST" },
  };
  const calculation = calculateDocument(doc);
  assert.equal(calculation.total, 13999n);
  assert.equal(calculation.balance, 3999n);
  assert.equal(calculation.tax, 844n);
  assert.equal(calculation.taxTotals[0][1] + calculation.taxTotals[1][1], calculation.tax);
  for (const currency of currencies) assert.match(calculateDocument({ ...example, accounting: { ...example.accounting, currency } }).format(33n), new RegExp(currency));
  assert.throws(() => calculateDocument({ ...example, accounting: { ...example.accounting, discountMode: "Percent", discount: "101" } }), /discount exceeds/);
});

test("All seven document types render a valid PDF and 1, 10, 30 and 100 items paginate", async () => {
  for (const type of documentTypes) {
    const doc = { ...example, type, receipt: { amount: "50.00", method: "Cash", transaction: "R001", paymentDate: "2025-01-18" } };
    assert.equal(documentIssue(doc), "");
    const rendered = await renderDocument(doc, font);
    assert.equal((await PDFDocument.load(rendered.bytes)).getPageCount(), rendered.pages);
  }
  const pages = [];
  for (const count of [1, 10, 30, 100]) {
    const items = Array.from({ length: count }, (_, index) => ({ ...example.items[0], name: `Item ${index + 1}`, description: "A long description ".repeat(12) }));
    const rendered = await renderDocument({ ...example, items }, font);
    pages.push(rendered.pages);
    assert.equal((await PDFDocument.load(rendered.bytes)).getPageCount(), rendered.pages);
  }
  assert.deepEqual(pages, [1, 2, 4, 12]);
  assert.match(documentIssue({ ...example, type: "Payment receipt" }), /payment date/);
  assert.match(documentIssue({ ...example, details: { ...example.details, issue: "2025-02-30" } }), /dates/);
});

test("Seven barcode encoders enforce formats and retain exact identifiers", async () => {
  for (const [format, value] of examples) {
    const encoded = await encodeBarcode(value, format);
    assert.equal(encoded.value, value);
    assert.ok(encoded.bits?.startsWith("1") || encoded.matrix?.data.length > 0);
  }
  assert.equal(validateBarcode("9638507", "EAN-8", true), "96385074");
  assert.throws(() => validateBarcode("96385075", "EAN-8", true), /incorrect/);
  assert.throws(() => validateBarcode("lowercase", "Code 39"), /uppercase/);
});

test("Labels retain physical dimensions, paginate around used slots and safely archive duplicate SKUs", async () => {
  const label = await makeLabel({ ...blankProduct, value: "LOT-001", name: '<script>& "Hi"', copies: "3" }, baseLabel);
  const dimensions = rasterDimensions(label, 300);
  assert.equal(dimensions.width, 709);
  assert.equal(dimensions.height, 472);
  assert.match(labelSvg(label), /width="60mm" height="40mm"/);
  assert.match(labelSvg(label), /&lt;script&gt;&amp;/);
  const options = { ...baseSheet, kind: "Custom", width: 140, height: 100, start: 4 };
  const plan = planSheet(label, options, 3);
  assert.equal(plan.capacity, 4);
  assert.equal(plan.pages, 2);
  assert.deepEqual(plan.place(0), { page: 0, x: 70, y: 50 });
  const pdf = await labelsPdf([label], options, font);
  const loaded = await PDFDocument.load(pdf.bytes);
  assert.equal(loaded.getPageCount(), 2);
  assert.equal(loaded.getPage(0).getWidth(), 140 * pointsPerMm);
  const archive = await labelsZip([
    { row: 1, label, sku: "same", name: "" }, { row: 2, label, sku: "same", name: "" }, { row: 3, error: "invalid", sku: "bad", name: "" },
  ], "svg", 300, (value, extension) => `${value}.${extension}`, () => {}, new AbortController().signal);
  const zip = new TextDecoder().decode(await archive.blob.arrayBuffer());
  assert.equal(archive.exported, 2);
  assert.ok(zip.includes("same.svg") && zip.includes("same-2.svg") && !zip.includes("bad.svg"));
});

test("New tools appear in the catalog, search and canonical routes", () => {
  assert.equal(categories.filter(({ id }) => id !== "all").length, 7);
  assert.equal(tools.length, 36);
  assert.equal(indexableRoutes.length, 66);
  for (const [query, category, id] of [
    ["compare spreadsheet", "Data", "excel-csv-cleaner"],
    ["purchase order", "Business", "document-generator"],
    ["thermal SKU", "Business", "barcode-label-studio"],
  ]) {
    assert.equal(findTools(query, category)[0]?.id, id);
    assert.ok(indexableRoutes.some((route) => route.path === tools.find((tool) => tool.id === id)?.href));
  }
});
