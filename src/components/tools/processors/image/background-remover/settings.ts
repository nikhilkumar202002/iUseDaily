export const backgroundImageAccept = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
export const backgroundImageLimits = { fileMB: 15, pixels: 12_000_000, edge: 5_000 };
export const previewEdge = 960;
export const modelEdge = 1024;
export const modelBytes = 46_360_717;
export const modelDirectory = "/background-remover/isnet-general-f1b1c6f7/";
// Split to stay under the 25 MiB Cloudflare Workers static asset limit. Joined in order.
export const modelParts = [
  { path: `${modelDirectory}model.part0.onnx`, bytes: 23_180_359 },
  { path: `${modelDirectory}model.part1.onnx`, bytes: 23_180_358 },
] as const;
// ISNet (DIS) input normalization, matching the reference rembg preprocessing.
export const modelMean = [0.5, 0.5, 0.5] as const;
export const modelDeviation = [1, 1, 1] as const;
export const runtimePath = "/background-remover/runtime/1.31.1/";

export type BackgroundChoice =
  | { color: string }
  | { image: Blob };

export type RemovalRequest =
  | { kind: "remove"; source: Blob; width: number; height: number }
  | { kind: "flatten"; cutout: Blob; background: BackgroundChoice };

export type RemovalMessage =
  | { kind: "download"; received: number; total: number }
  | { kind: "initializing"; backend: "WebGPU" | "WASM" }
  | { kind: "segmenting"; backend: "WebGPU" | "WASM" }
  | { kind: "encoding" }
  | { kind: "done"; output: Blob; preview?: Blob }
  | { kind: "error"; message: string };

export function backgroundFilename(value: string, fallback: string) {
  const stripExtension = (text: string) => text.trimEnd().replace(/(?:\s*\.(?:png|jpe?g|webp))+$/i, "");
  const safe = value.normalize("NFC").replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "-").trim().replace(/[. ]+$/g, "");
  const base = Array.from(stripExtension(safe).replace(/^[. ]+|[. ]+$/g, "")).slice(0, 60).join("");
  const name = stripExtension(base).replace(/[. ]+$/g, "") || fallback;
  return `${/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(name) ? "_" : ""}${name}.png`;
}

export function defaultBackgroundFilename(original: string) {
  const base = backgroundFilename(original, "image").replace(/\.png$/, "");
  return backgroundFilename(`${Array.from(base).slice(0, 46).join("")}-no-background`, "image-no-background");
}

export function maskAlpha(probabilities: Float32Array) {
  let min = 1;
  let max = 0;
  for (const value of probabilities) {
    if (!Number.isFinite(value)) throw new Error("The model produced an invalid foreground mask.");
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const spread = max - min;
  return Uint8ClampedArray.from(probabilities, (value) => {
    // Normalize meaningful contrast without amplifying a nearly uniform mask.
    const alpha = spread > 0.1 ? (value - min) / spread : value;
    return Math.round(Math.max(0, Math.min(1, (alpha - 0.02) / 0.96)) * 255);
  });
}

export function coverRect(sourceWidth: number, sourceHeight: number, width: number, height: number) {
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  return { x: (width - drawWidth) / 2, y: (height - drawHeight) / 2, width: drawWidth, height: drawHeight };
}
