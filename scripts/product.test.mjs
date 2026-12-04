import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber } from "pdf-lib";
import { findTools, readToolCategory } from "../app/lib/tool-search.ts";
import { wallClockToUtcInstant } from "../src/components/tools/processors/other/time-converter.ts";
import { mergePdfFiles } from "../src/components/tools/processors/pdf/merge-pdf.ts";
import { compressPdfFile } from "../src/components/tools/processors/pdf/compress-pdf.ts";

test("catalog search matches task phrases across word order and punctuation", () => {
  assert.equal(findTools("PDF, merge", "all")[0]?.id, "pdf-merge");
  assert.equal(findTools("compress images", "all")[0]?.id, "image-compress");
  assert.equal(findTools("count words", "all")[0]?.id, "word-counter");
  assert.deepEqual(findTools("compress images", "PDF"), []);
  assert.equal(readToolCategory("image"), "Image");
});

test("time converter distinguishes skipped, repeated, and valid times near clock changes", () => {
  const cases = [
    ["America/New_York", 3, 8, 2, 30, "2026-03-08T07:30:00.000Z", true, false],
    ["America/New_York", 3, 8, 3, 30, "2026-03-08T07:30:00.000Z", false, false],
    ["America/New_York", 11, 1, 1, 30, "2026-11-01T05:30:00.000Z", false, true],
    ["Europe/London", 3, 29, 2, 30, "2026-03-29T01:30:00.000Z", false, false],
    ["Australia/Sydney", 4, 5, 2, 30, "2026-04-04T15:30:00.000Z", false, true],
    ["Australia/Lord_Howe", 4, 5, 1, 45, "2026-04-04T14:45:00.000Z", false, true],
    ["Australia/Lord_Howe", 10, 4, 2, 15, "2026-10-03T15:45:00.000Z", true, false],
  ];
  for (const [zone, month, day, hour, minute, iso, gap, repeated] of cases) {
    const result = wallClockToUtcInstant({ year: 2026, month, day, hour, minute }, zone);
    assert.deepEqual([result.utcDate.toISOString(), result.isDstGap, result.isDstAmbiguous], [iso, gap, repeated], zone);
    assert.equal(Boolean(result.notice), gap || repeated);
  }
});

test("basic PDF optimization keeps document information and honors the supplied filename", async () => {
  const source = await PDFDocument.create();
  source.addPage();
  source.setTitle("Sample document");
  source.setCreator("Original creator");
  const file = new File([await source.save({ useObjectStreams: false })], "sample.pdf", { type: "application/pdf" });
  const result = await compressPdfFile(file, { level: "basic", outputFilename: "custom.pdf" });
  try {
    assert.equal(result.fileName, "custom.pdf");
    const response = await fetch(result.downloadUrl);
    const output = await PDFDocument.load(await response.arrayBuffer(), { updateMetadata: false });
    assert.equal(output.getTitle(), "Sample document");
    assert.equal(output.getCreator(), "Original creator");
    assert.equal(output.getPageCount(), 1);
  } finally {
    URL.revokeObjectURL(result.downloadUrl);
  }
});

test("PDF merge creates one bookmark at the first page of each source when enabled", async () => {
  async function fixture(name, pages) {
    const document = await PDFDocument.create();
    for (let i = 0; i < pages; i++) document.addPage();
    return new File([await document.save()], name, { type: "application/pdf" });
  }
  const sources = await Promise.all([fixture("First.pdf", 2), fixture("Résumé.pdf", 1)]);
  const outlineKey = PDFName.of("Outlines");
  for (const includeBookmarks of [false, true]) {
    const result = await mergePdfFiles(sources, { includeBookmarks });
    try {
      const response = await fetch(result.downloadUrl);
      const output = await PDFDocument.load(await response.arrayBuffer());
      assert.equal(output.getPageCount(), 3);
      if (!includeBookmarks) {
        assert.equal(output.catalog.has(outlineKey), false);
        continue;
      }
      const outline = output.catalog.lookup(outlineKey, PDFDict);
      assert.equal(outline.lookup(PDFName.of("Count"), PDFNumber).asNumber(), 2);
      for (const [index, position] of ["First", "Last"].entries()) {
        const entry = outline.lookup(PDFName.of(position), PDFDict);
        assert.equal(entry.lookup(PDFName.of("Title"), PDFHexString).decodeText(), sources[index].name);
        const dest = entry.lookup(PDFName.of("Dest"), PDFArray);
        assert.equal(dest.get(0).toString(), output.getPage(index * 2).ref.toString());
      }
    } finally {
      URL.revokeObjectURL(result.downloadUrl);
    }
  }
});
