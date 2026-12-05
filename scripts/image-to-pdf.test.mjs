import assert from "node:assert/strict";
import { deflateSync, crc32 } from "node:zlib";
import { test } from "node:test";
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { checkImageDimensions, imagePdfLimits, readImageHeader } from "../src/components/tools/processors/pdf/image-input.ts";
import { convertImagesToPdf, getPageLayout, sanitizePdfFilename } from "../src/components/tools/processors/pdf/image-to-pdf.ts";

const defaults = {
  pageSize: "a4",
  orientation: "auto",
  fit: "contain",
  margin: "small",
  quality: "original",
  outputFilename: "Pages.pdf",
};

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.001, `${actual} ≠ ${expected}`);
const pt = (mm) => mm * 72 / 25.4;
const pngSignature = Buffer.from("89504e470d0a1a0a", "hex");

function pngChunk(type, data = Buffer.alloc(0)) {
  const payload = Buffer.concat([Buffer.from(type), data]);
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  payload.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(payload), data.length + 8);
  return chunk;
}

function png(width, height, rgb, alpha) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6], 8);
  const rows = Buffer.concat(Array.from({ length: height }, () =>
    Buffer.from([0, ...Array.from({ length: width }, () => [...rgb, alpha]).flat()]),
  ));
  return Buffer.concat([pngSignature, pngChunk("IHDR", header), pngChunk("IDAT", deflateSync(rows)), pngChunk("IEND")]);
}

test("PDF filename handles duplicate extensions, reserved names, Unicode and invalid characters", () => {
  assert.equal(sanitizePdfFilename("  मेरी फ़ाइल.PDF.pdf  "), "मेरी फ़ाइल.pdf");
  assert.equal(sanitizePdfFilename("class/notes?:.pdf"), "class-notes--.pdf");
  assert.equal(sanitizePdfFilename("CON.pdf"), "_CON.pdf");
  assert.equal(sanitizePdfFilename(" .pdf.pdf "), "iusedaily-images.pdf");
  assert.ok(Buffer.byteLength(sanitizePdfFilename("📚".repeat(75))) <= 255);
  assert.equal(sanitizePdfFilename(`${"a".repeat(56)}.pdf extra`), `${"a".repeat(56)}.pdf`);
});

test("image preflight rejects unsupported and truncated input and oversized pixel budgets", () => {
  const source = png(3, 2, [255, 0, 0], 128);
  assert.deepEqual(readImageHeader(Uint8Array.from(source).buffer), {
    format: "png", width: 3, height: 2, normalize: false,
  });
  assert.throws(() => readImageHeader(Uint8Array.from(source.subarray(0, -3)).buffer), /corrupted/);
  const damaged = Uint8Array.from(source);
  damaged[42] ^= 1;
  assert.throws(() => readImageHeader(damaged.buffer), /corrupted/);
  const extendedWebp = Uint8Array.from(Buffer.from("524946461600000057454250565038580a00000000000000bd0000770000", "hex"));
  assert.deepEqual(readImageHeader(extendedWebp.buffer), { format: "webp", width: 190, height: 120, normalize: true });
  assert.throws(() => readImageHeader(new TextEncoder().encode("fake PNG").buffer), /Choose a JPG/);
  assert.throws(() => checkImageDimensions(5_000, 5_000, imagePdfLimits.maxTotalPixels), /20 MP/);
  assert.throws(() => checkImageDimensions(12_001, 2, imagePdfLimits.maxTotalPixels), /12,000 pixels/);
  assert.throws(() => checkImageDimensions(2000, 2000, 3_000_000), /72 MP total/);
});

test("page presets use physical PDF dimensions and margins for all orientations", () => {
  const sizes = { a4: [pt(210), pt(297)], a3: [pt(297), pt(420)], a5: [pt(148), pt(210)], letter: [612, 792], legal: [612, 1008], original: [80, 120] };
  for (const [pageSize, [width, height]] of Object.entries(sizes)) {
    for (const [margin, mm] of [["none", 0], ["small", 5], ["medium", 10], ["large", 20]]) {
      const options = { ...defaults, pageSize, margin };
      const extra = pageSize === "original" ? pt(mm) * 2 : 0;
      const portrait = getPageLayout({ width: 80, height: 120, rotation: 0 }, options);
      const landscape = getPageLayout({ width: 80, height: 120, rotation: 90 }, options);
      const forced = getPageLayout({ width: 80, height: 120, rotation: 90 }, { ...options, orientation: "portrait" });
      close(portrait.width, width + extra);
      close(portrait.height, height + extra);
      close(landscape.width, height + extra);
      close(landscape.height, width + extra);
      close(forced.width, portrait.width);
      close(portrait.margin, pt(mm));
      close(portrait.availableWidth, portrait.width - pt(mm) * 2);
    }
  }
});

test("contain, cover and original size keep proportions and center quarter turns", () => {
  for (const fit of ["contain", "cover", "original"]) {
    for (const rotation of [0, 90, 180, 270]) {
      const layout = getPageLayout({ width: 120, height: 40, rotation }, { ...defaults, fit });
      close(layout.drawWidth / layout.drawHeight, 3);
      const sideways = rotation % 180 !== 0;
      const left = layout.x - (rotation === 180 ? layout.drawWidth : rotation === 270 ? layout.drawHeight : 0);
      const bottom = layout.y - (rotation === 90 ? layout.drawWidth : rotation === 180 ? layout.drawHeight : 0);
      const drawnWidth = sideways ? layout.drawHeight : layout.drawWidth;
      const drawnHeight = sideways ? layout.drawWidth : layout.drawHeight;
      close(left + drawnWidth / 2, layout.width / 2);
      close(bottom + drawnHeight / 2, layout.height / 2);
      if (fit === "contain") assert.ok(left >= layout.margin - 0.001 && bottom >= layout.margin - 0.001);
      if (fit === "cover") assert.ok(left <= layout.margin + 0.001 && bottom <= layout.margin + 0.001);
      if (fit === "original") close(layout.drawWidth, 120);
    }
  }
});

test("generated PDF keeps input order, rotated page dimensions, PNG alpha and fill clipping", async () => {
  const makePage = (name, width, height, colour, alpha, rotation) => ({
    file: new File([png(width, height, colour, alpha)], name, { type: "image/png" }),
    format: "png", width, height, normalize: false, rotation,
  });
  const red = makePage("red.png", 2, 3, [255, 0, 0], 100, 0);
  const blue = makePage("blue.png", 5, 2, [0, 0, 255], 255, 90);
  const progress = [];
  const result = await convertImagesToPdf([blue, red], {
    ...defaults,
    pageSize: "original",
    fit: "cover",
    margin: "none",
    onProgress: (percent) => progress.push(percent),
  });
  try {
    const response = await fetch(result.downloadUrl);
    assert.equal(response.headers.get("content-type"), "application/pdf");
    const doc = await PDFDocument.load(await response.arrayBuffer());
    assert.equal(result.pageCount, 2);
    assert.equal(doc.getPageCount(), 2);
    assert.deepEqual(doc.getPages().map((page) => page.getSize()), [{ width: 2, height: 5 }, { width: 2, height: 3 }]);
    for (const [index, page] of doc.getPages().entries()) {
      const images = page.node.normalizedEntries().XObject;
      const image = images.lookup(images.keys()[0], PDFRawStream);
      const rgb = [...decodePDFRawStream(image).decode().slice(0, 3)];
      assert.deepEqual(rgb, index === 0 ? [0, 0, 255] : [255, 0, 0]);
      assert.equal(image.dict.has(PDFName.of("SMask")), index === 1);
      const { Contents } = page.node.normalizedEntries();
      const operands = Contents.asArray().map((ref) => doc.context.lookup(ref))
        .filter((stream) => stream instanceof PDFRawStream)
        .map((stream) => Buffer.from(decodePDFRawStream(stream).decode()).toString()).join("\n");
      assert.match(operands, /re\nW\nn\n/);
    }
    assert.deepEqual(progress, [0, 5, 48, 90, 95, 100]);
  } finally {
    URL.revokeObjectURL(result.downloadUrl);
  }
});
