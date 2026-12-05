import { copyFile, mkdir, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const dist = dirname(require.resolve("onnxruntime-web"));
const assets = [
  "ort.wasm.min.mjs",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
  "ort.jspi.min.mjs",
  "ort-wasm-simd-threaded.jspi.mjs",
  "ort-wasm-simd-threaded.jspi.wasm",
];

export async function prepareBackgroundRuntime(root = fileURLToPath(new URL("../", import.meta.url))) {
  const version = require(join(dist, "../package.json")).version;
  const target = join(root, "public", "background-remover", "runtime", version);
  await mkdir(target, { recursive: true });
  await Promise.all(assets.map(async (asset) => {
    const source = join(dist, asset);
    if ((await stat(source)).size > 25 * 1024 * 1024) {
      throw new Error(`Background remover asset exceeds the Cloudflare static asset limit: ${asset}`);
    }
    await copyFile(source, join(target, asset));
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await prepareBackgroundRuntime();
