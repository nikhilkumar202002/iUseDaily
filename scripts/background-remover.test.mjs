import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { indexableRoutes } from "../app/config/public-routes.ts";
import { tools } from "../app/config/tools.ts";
import { findTools } from "../app/lib/tool-search.ts";
import { backgroundFilename, coverRect, defaultBackgroundFilename, maskAlpha, modelBytes, modelPath, runtimePath } from "../src/components/tools/processors/image/background-remover/settings.ts";

test("pins the public model and keeps its license alongside the weights", () => {
  const bytes = readFileSync(`public${modelPath}`);
  assert.equal(bytes.length, modelBytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8");
  assert.ok(existsSync(`public${modelPath.replace("model.onnx", "LICENSE.txt")}`));
  assert.ok(existsSync("public/background-remover/onnxruntime-LICENSE.txt"));
  assert.ok(existsSync("public/background-remover/onnxruntime-ThirdPartyNotices.txt"));
  const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(runtimePath, `/background-remover/runtime/${dependencies["onnxruntime-web"]}/`);
});

test("model alpha keeps opaque, transparent and soft pixels without amplifying near-uniform masks", () => {
  assert.deepEqual([...maskAlpha(new Float32Array([0.12, 0.5, 0.88]))], [0, 128, 255]);
  assert.deepEqual([...maskAlpha(new Float32Array([0, 0, 0]))], [0, 0, 0]);
  assert.deepEqual([...maskAlpha(new Float32Array([0.5, 0.5, 0.5]))], [128, 128, 128]);
  assert.throws(() => maskAlpha(new Float32Array([NaN])), /invalid foreground mask/);
});

test("background replacement center-crops without stretching", () => {
  assert.deepEqual(coverRect(400, 200, 100, 100), { x: -50, y: 0, width: 200, height: 100 });
  assert.deepEqual(coverRect(100, 200, 100, 100), { x: 0, y: -50, width: 100, height: 200 });
});

test("output naming keeps a single PNG extension and sanitizes custom names", () => {
  assert.equal(defaultBackgroundFilename("Portrait.jpeg"), "Portrait-no-background.png");
  assert.equal(defaultBackgroundFilename(".png"), "image-no-background.png");
  assert.equal(backgroundFilename(" Product/shot.PNG.png ", "image"), "Product-shot.png");
  assert.equal(backgroundFilename("CON", "image"), "_CON.png");
  assert.match(defaultBackgroundFilename("🤍".repeat(100) + ".webp"), /-no-background\.png$/);
  assert.ok(Buffer.byteLength(backgroundFilename("🤍".repeat(100), "image")) <= 255);
});

test("background remover is discoverable through the image catalog, search and sitemap", () => {
  const path = "/tools/image/background-remover";
  assert.equal(tools.find(({ href }) => href === path)?.category, "Image");
  assert.equal(indexableRoutes.filter((route) => route.path === path).length, 1);
  assert.equal(findTools("transparent png maker", "Image")[0]?.href, path);
});
