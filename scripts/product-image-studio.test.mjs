import assert from "node:assert/strict";
import { test } from "node:test";
import { makeStudioCsv, plannedName, readCatalogueCsv, reserveImageName, safeImageName } from "../src/components/tools/processors/image/product-studio/business.ts";
import { getVisibleBounds, planComposition } from "../src/components/tools/processors/image/product-studio/geometry.ts";
import { applyStudioPreset, defaultStudioConfig, effectiveConfig } from "../src/components/tools/processors/image/product-studio/settings.ts";
import { parsePresets, serializePresets } from "../src/components/tools/processors/image/product-studio/preset-store.ts";

test("exact, fit, fill and original preserve proportions, padding and the upscaling cap", () => {
  const subject = { x: 10, y: 20, width: 100, height: 50 };
  const opts = { ...defaultStudioConfig, width: 200, height: 200, padding: 10 };
  const exact = planComposition(120, 90, subject, opts);
  assert.deepEqual(exact.draw, { x: 20, y: 60, width: 160, height: 80 });
  assert.equal(planComposition(120, 90, subject, { ...opts, sizing: "fit" }).height, 100);
  assert.equal(planComposition(120, 90, subject, { ...opts, sizing: "fill" }).draw.width, 320);
  assert.equal(planComposition(120, 90, subject, { ...opts, sizing: "original" }).width, 120);
  assert.equal(planComposition(120, 90, subject, { ...opts, preventUpscale: true }).draw.width, 100);
  assert.throws(() => planComposition(120, 90, subject, { ...opts, width: 5000, height: 5000 }), /output exceeds/);
});

test("visible bounds distinguish foreground, transparent and fully opaque pixels", () => {
  const rgba = new Uint8ClampedArray(6 * 8 * 4);
  assert.equal(getVisibleBounds(rgba, 6, 8), null);
  rgba[(3 * 6 + 2) * 4 + 3] = 255;
  rgba[(4 * 6 + 4) * 4 + 3] = 130;
  assert.deepEqual(getVisibleBounds(rgba, 6, 8), { x: 2, y: 3, width: 3, height: 2 });
  rgba.fill(255);
  assert.deepEqual(getVisibleBounds(rgba, 6, 8), { x: 0, y: 0, width: 6, height: 8 });
});

test("CSV mappings support quoted fields and filenames stay unique and flat", () => {
  const mapping = readCatalogueCsv('\ufefforiginal_filename,sku,product_name,output_filename\r\n"shoe, blue.png",SKU-1001,"Leather ""Blue""","../front.webp"\r\n');
  const values = mapping.get("shoe, blue.png");
  assert.equal(values.productName, 'Leather "Blue"');
  const used = new Set();
  const config = { ...defaultStudioConfig, format: "webp", naming: "sku" };
  assert.equal(plannedName("shoe, blue.png", 0, config, values, used), "-front.webp");
  assert.equal(plannedName("shoe, blue.png", 1, config, values, used), "-front-2.webp");
  assert.equal(plannedName("other.png", 2, config, { sku: values.sku }, used), "SKU-1001.webp");
  assert.equal(reserveImageName("sku-1001", "webp", used), "sku-1001-2.webp");
  assert.equal(safeImageName("CON.jpg.png", "jpg"), "_CON.jpg");
  assert.throws(() => readCatalogueCsv('original_filename,sku\na.png,a\nA.PNG,b'), /duplicate/);
  assert.match(makeStudioCsv([["=A1", "\tx", "x,y", 20]]), /^"'=A1","'\tx","x,y","20"/);
});

test("saved presets validate version, dimensions and fields without carrying image data", () => {
  const raw = serializePresets([{ name: "Jewellery", config: { ...defaultStudioConfig, background: "image" } }]);
  assert.equal(parsePresets(raw)[0].config.background, "image");
  assert.throws(() => parsePresets(raw.replace('"version": 1', '"version": 2')), /version 1/);
  assert.throws(() => parsePresets(raw.replace('"width": 1200', '"width": -1')), /version 1/);
  assert.equal(parsePresets(raw.replace('"width": 1200', '"width": 1200, "file": "image data"'))[0].config.file, undefined);
});

test("marketplace presets supply editable sizes and retain watermark restrictions on overrides", () => {
  const ebay = applyStudioPreset({ ...defaultStudioConfig, watermark: "text" }, "ebay");
  assert.equal(ebay.width, 1600);
  assert.equal(ebay.watermark, "none");
  assert.equal(effectiveConfig(ebay, { watermark: "logo", width: 1500 }).watermark, "none");
  assert.equal(effectiveConfig(ebay, { width: 1500 }).width, 1500);
});
