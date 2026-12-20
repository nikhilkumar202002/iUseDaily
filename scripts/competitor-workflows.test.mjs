import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import { applicationSamples } from "../app/config/application-samples.ts";
import { sampleInventoryCsv, sampleLabelRows, sampleQuotation } from "../app/config/business-samples.ts";
import { guidePath, guides } from "../app/config/guides.ts";
import { indexableRoutes } from "../app/config/public-routes.ts";
import { toolEditorial } from "../app/config/tool-editorial.ts";
import { baseLabel, blankProduct, makeLabel, productColumns } from "../src/components/tools/processors/business/barcode.ts";
import { calculateDocument, documentIssue } from "../src/components/tools/processors/business/document.ts";
import { minifyCss, runFormat } from "../src/components/tools/processors/developer/format.ts";
import { parseJson, sampleJson, stringifyJson } from "../src/components/tools/processors/developer/json.ts";
import { decodeJwt, jwtStatus, sampleJwt } from "../src/components/tools/processors/developer/jwt.ts";
import { compressPdfFile } from "../src/components/tools/processors/pdf/compress-pdf.ts";
import { readImageHeader } from "../src/components/tools/processors/pdf/image-input.ts";
import { convertImagesToPdf } from "../src/components/tools/processors/pdf/image-to-pdf.ts";
import { applyOperation, makeDataset } from "../src/components/tools/processors/tabular/cleaner.ts";
import { parseDelimited } from "../src/components/tools/processors/tabular/delimited.ts";

async function sampleFile({ name, type }) {
  const bytes = await readFile(new URL(`../public/samples/${name}`, import.meta.url));
  return new File([bytes], name, { type });
}

async function inspectPdfResult(result) {
  try {
    const bytes = await (await fetch(result.downloadUrl)).arrayBuffer();
    return { bytes: bytes.byteLength, document: await PDFDocument.load(bytes) };
  } finally {
    URL.revokeObjectURL(result.downloadUrl);
  }
}

test("the downloadable JPG and PNG application samples become two PDF pages in their chosen order", async () => {
  const images = await Promise.all(applicationSamples.images.files.map(async (item) => {
    const file = await sampleFile(item);
    return { ...readImageHeader(await file.arrayBuffer()), file, rotation: 0 };
  }));
  assert.deepEqual(images.map(({ format }) => format), ["jpeg", "png"]);
  const output = await inspectPdfResult(await convertImagesToPdf(images, {
    pageSize: "original", orientation: "auto", fit: "contain", margin: "none", quality: "original", outputFilename: "application-sample.pdf",
  }));
  assert.deepEqual(output.document.getPages().map((page) => page.getSize()),
    images.map(({ width, height }) => ({ width, height })));
});

test("both sample PDFs retain two pages and report actual output size", async () => {
  for (const sample of [applicationSamples.textPdf, applicationSamples.scannedPdf]) {
    const file = await sampleFile(sample.files[0]);
    const result = await compressPdfFile(file, { level: "basic" });
    const output = await inspectPdfResult(result);
    assert.equal(output.document.getPageCount(), 2);
    assert.equal(result.meta.compressedSize, output.bytes);
    assert.equal(result.isSmaller, output.bytes < file.size);
  }
});

test("the inventory sample deduplicates by SKU and matches the label and quotation samples", async () => {
  const data = makeDataset(parseDelimited(sampleInventoryCsv).rows, 0);
  const clean = applyOperation(data, { kind: "dedupe", cols: [1], ids: [], input: "first", output: "" });
  assert.equal(data.rows.length, 3);
  assert.equal(clean.changed, 1);
  assert.deepEqual([clean.data.headers, ...clean.data.rows.map(({ cells }) => cells)], sampleLabelRows);
  assert.deepEqual(sampleLabelRows[0], [...productColumns]);
  const labels = await Promise.all(clean.data.rows.map(({ cells }) =>
    makeLabel({ ...blankProduct, name: cells[0], value: cells[2], copies: cells[10] }, baseLabel)));
  assert.deepEqual(labels.map(({ copies }) => copies), [2, 1]);
  assert.equal(documentIssue(sampleQuotation), "");
  assert.equal(documentIssue({ ...sampleQuotation, type: "Invoice" }), "");
  assert.equal(calculateDocument(sampleQuotation).total, 1125n);
});

test("developer examples match their outputs and distinguish parsing from verification", async () => {
  const json = toolEditorial["/tools/developer/json-formatter"].comparison;
  assert.equal(json.before, sampleJson);
  assert.equal(stringifyJson(parseJson(json.before).root, { indent: 2 }), json.after);
  const jwt = decodeJwt(sampleJwt);
  assert.equal(jwt.subject, "demo-user");
  assert.equal(jwtStatus(jwt, Date.UTC(2026, 11, 14)).state, "expired");
  assert.equal(Buffer.from(jwt.signature, "base64url").toString(), "synthetic-signature-placeholder");
  const css = toolEditorial["/tools/developer/css-formatter"].comparison;
  const format = (code) => runFormat({ language: "css", code, mode: "format", indent: 2 });
  assert.equal((await format(css.before)).trim(), css.after);
  await assert.rejects(format(".card {"));
  assert.equal(minifyCss('.card::before { content: ";}"; }'), '.card::before{content: ";}"}');
});

test("workflow links point to existing canonical tools and guides", () => {
  const publicPaths = new Set(indexableRoutes.map(({ path }) => path));
  for (const [path, content] of Object.entries(toolEditorial)) {
    for (const { href } of content.links ?? []) assert.ok(publicPaths.has(href), `${path} -> ${href}`);
  }
  for (const guide of guides) {
    for (const section of guide.sections) {
      for (const { href } of section.links ?? []) assert.ok(publicPaths.has(href), `${guidePath(guide.slug)} -> ${href}`);
    }
  }
});
