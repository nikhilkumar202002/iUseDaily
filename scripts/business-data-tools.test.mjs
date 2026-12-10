import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import { categories, tools } from "../app/config/tools.ts";
import { indexableRoutes } from "../app/config/public-routes.ts";
import { findTools } from "../app/lib/tool-search.ts";
import { parseDelimited, encodeDelimited } from "../src/components/tools/processors/tabular/delimited.ts";
import zxing from "@zxing/library";
import { applyOperation, buildRecipe, compareDatasets, makeDataset, profile, resolveRecipeRules, runOperations, validationFailures } from "../src/components/tools/processors/tabular/cleaner.ts";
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
  assert.deepEqual(pages, [1, 2, 4, 10]);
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
  assert.equal(categories.filter(({ id }) => id !== "all").length, 8);
  assert.equal(tools.length, 64);
  assert.equal(indexableRoutes.length, 108);
  assert.ok(indexableRoutes.some(({ path }) => path === "/faq"));
  for (const [query, category, id] of [
    ["compare spreadsheet", "Data", "excel-csv-cleaner"],
    ["purchase order", "Business", "document-generator"],
    ["thermal SKU", "Business", "barcode-label-studio"],
  ]) {
    assert.equal(findTools(query, category)[0]?.id, id);
    assert.ok(indexableRoutes.some((route) => route.path === tools.find((tool) => tool.id === id)?.href));
  }
});

test("Cleaning recipes adapt to detected columns, report per-step counts and resolve rules after column removal", () => {
  const data = makeDataset([
    ["Customer name", "Email", "Phone", "Notes", "SKU", "Price"],
    ["  Asha  Rao ", "ASHA@Example.test ", "+919876543210", "", "001", "4.50"],
    ["  Asha  Rao ", "ASHA@Example.test ", "+919876543210", "", "001", "4.50"],
    ["", "", "", "", "", ""],
    ["Ben", "not-an-email", "", "", "002", "abc"],
  ], 0);
  const contact = buildRecipe("Customer contact cleanup", data);
  const result = runOperations(data, contact.operations);
  assert.equal(result.steps.length, contact.operations.length);
  assert.equal(result.changed, result.steps.reduce((sum, step) => sum + step.changed, 0));
  assert.equal(result.data.rows.length, 2);
  assert.deepEqual(result.data.rows[0].cells.slice(0, 2), ["Asha Rao", "asha@example.test"]);
  assert.equal(result.data.rows[0].cells[4], "001");
  const rules = resolveRecipeRules(contact.rules, result.data.headers);
  assert.ok(rules.some((rule) => rule.kind === "Email syntax" && rule.col === 1));
  assert.equal(rules.flatMap((rule) => validationFailures(result.data, rule)).length, 1);
  const sales = buildRecipe("Sales report cleanup", data);
  const cleaned = runOperations(data, sales.operations).data;
  assert.ok(!cleaned.headers.includes("Notes"));
  const resolved = resolveRecipeRules(sales.rules, cleaned.headers);
  assert.deepEqual(resolved.filter((rule) => rule.kind === "Number").map((rule) => cleaned.headers[rule.col]), ["Price"]);
  assert.equal(profile(data).summaries[2].type, "Phone number");
  const product = runOperations(data, buildRecipe("Product catalogue cleanup", data).operations).data;
  assert.deepEqual(product.rows.map(({ cells }) => cells[4]), ["001", "002"]);
  assert.throws(() => buildRecipe("Email list formatting", makeDataset([["Name"], ["A"]], 0)), /No email column/);
});

test("Wide pages use separate numeric columns while totals stay exact", async () => {
  const doc = { ...example, items: [{ ...blankItem, name: "Widget", quantity: "2", price: "12.5", tax: "18", discountMode: "Percent", discount: "10" }] };
  const totals = calculateDocument(doc);
  assert.match(totals.unitPrice("12.5"), /^USD\s12\.50$/);
  assert.equal(totals.unitPrice("0.1234"), "USD 0.1234");
  assert.equal(totals.lines[0].discount, 250n);
  assert.equal(totals.total, 2655n);
  for (const paper of ["A4", "A5", "US Letter"]) {
    const rendered = await renderDocument({ ...doc, style: { ...doc.style, paper } }, font);
    assert.equal((await PDFDocument.load(rendered.bytes)).getPageCount(), 1);
  }
});

test("Sheet plans report skipped and empty positions for partially used sheets", async () => {
  const label = await makeLabel({ ...blankProduct, value: "LOT-001" }, baseLabel);
  const plan = planSheet(label, { ...baseSheet, kind: "Custom", width: 140, height: 100, start: 2 }, 5);
  assert.deepEqual([plan.capacity, plan.pages, plan.labels, plan.skipped, plan.unused], [4, 2, 5, 1, 2]);
  assert.equal(plan.skipped + plan.labels + plan.unused, plan.pages * plan.capacity);
  const a4 = planSheet(label, baseSheet, 1);
  assert.ok(a4.columns * (label.width + baseSheet.gapX) - baseSheet.gapX + 2 * baseSheet.margin <= 210);
});

// Rasterizes the label geometry (bars and modules only) and decodes it with ZXing, an independent decoder.
function decodeLabel(label) {
  const scale = 4 / label.module;
  const width = Math.ceil(label.width * scale) + 40, height = Math.ceil(label.height * scale) + 40;
  const pixels = new Uint8ClampedArray(width * height).fill(255);
  for (const shape of label.shapes) {
    const x0 = Math.round(shape.x * scale) + 20, y0 = Math.round(shape.y * scale) + 20;
    const x1 = Math.round((shape.x + shape.width) * scale) + 20, y1 = Math.round((shape.y + shape.height) * scale) + 20;
    for (let y = y0; y < y1; y++) pixels.fill(0, y * width + x0, y * width + x1);
  }
  const { BinaryBitmap, DecodeHintType, HybridBinarizer, MultiFormatReader, RGBLuminanceSource } = zxing;
  const reader = new MultiFormatReader();
  reader.setHints(new Map([[DecodeHintType.TRY_HARDER, true]]));
  const result = reader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pixels, width, height))));
  return { text: result.getText(), format: zxing.BarcodeFormat[result.getBarcodeFormat()] };
}

test("An independent decoder reads every generated symbol back to the exact value", async () => {
  const expected = { "Code 128": "CODE_128", "Code 39": "CODE_39", "EAN-13": "EAN_13", "EAN-8": "EAN_8", "UPC-A": "UPC_A", "ITF-14": "ITF", "QR Code": "QR_CODE" };
  for (const [format, value] of [...examples, ["Code 128", "Internal SKU 00042"], ["QR Code", "SKU-001|USD 4.99"]]) {
    const label = await makeLabel({ ...blankProduct, value }, { ...baseLabel, width: 80, height: 50, format });
    const decoded = decodeLabel(label);
    assert.equal(decoded.text, value, format);
    assert.equal(decoded.format, expected[format], format);
  }
  const completed = await makeLabel({ ...blankProduct, value: "400638133393" }, { ...baseLabel, format: "EAN-13", check: true });
  assert.equal(decodeLabel(completed).text, "4006381333931");
});
