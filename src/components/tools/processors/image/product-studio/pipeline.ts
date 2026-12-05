import { coverRect, modelEdge } from "../background-remover/settings";
import type { SegmentationProgress } from "../background-remover/segmentation";
import { encodeCanvas, withDecodedImage } from "../raster-input";
import { getVisibleBounds, planComposition, type Rect } from "./geometry";
import { studioLimits, type StudioConfig, type StudioFormat } from "./settings";

type Surface = HTMLCanvasElement | OffscreenCanvas;
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export type StudioRequest = {
  source: Blob;
  format: StudioFormat;
  normalize: boolean;
  width: number;
  height: number;
  config: StudioConfig;
  background?: Blob;
  logo?: Blob;
  thumbnail: Blob;
};
export type StudioProgress = { text: string; bytes?: { current: number; total: number } };
export type StudioOutput = {
  blob: Blob;
  thumbnail: Blob;
  width: number;
  height: number;
  format: StudioFormat;
  aiApplied: boolean;
  warning?: string;
};

function surface(width: number, height: number, read = false) {
  const canvas: Surface = typeof document === "undefined"
    ? new OffscreenCanvas(width, height)
    : document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: read });
  if (!context) throw new Error("Cannot allocate an image canvas. Try a smaller image.");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

function clearCanvas(canvas?: Surface) {
  if (canvas) canvas.width = canvas.height = 0;
}

async function decode<T>(blob: Blob, process: (source: CanvasImageSource, width: number, height: number) => Promise<T>) {
  if (typeof document !== "undefined") {
    const format = blob.type.slice(6) as StudioFormat;
    return withDecodedImage(new File([blob], "image", { type: blob.type }), format,
      (image) => process(image, image.naturalWidth, image.naturalHeight));
  }
  const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  try {
    return await process(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

async function encode(canvas: Surface, type: string, quality?: number) {
  if ("convertToBlob" in canvas) {
    const result = await canvas.convertToBlob({ type, quality });
    if (result.type !== type) throw new Error(`This browser cannot export ${type.slice(6).toUpperCase()}.`);
    return result;
  }
  return encodeCanvas(canvas, type, quality);
}

async function preview(canvas: Surface) {
  const scale = Math.min(1, 480 / Math.max(canvas.width, canvas.height));
  const { canvas: small, context } = surface(Math.max(1, Math.round(canvas.width * scale)), Math.max(1, Math.round(canvas.height * scale)));
  try {
    context.drawImage(canvas, 0, 0, small.width, small.height);
    return await encode(small, "image/png");
  } finally {
    clearCanvas(small);
  }
}

function reportModelProgress(report: (stage: StudioProgress) => void, stage: SegmentationProgress) {
  if (stage.kind === "download") {
    report({ text: "Downloading the AI model from iUseDaily…", bytes: { current: stage.received, total: stage.total } });
  } else {
    report({ text: stage.kind === "initializing" ? `Initializing ${stage.backend}…` : `Separating foreground with ${stage.backend}…` });
  }
}

async function applyMask(canvas: Surface, context: Context, report: (stage: StudioProgress) => void) {
  try {
    const { segmentImage } = await import("../background-remover/segmentation");
    const alpha = await segmentImage(canvas, (stage) => reportModelProgress(report, stage));
    const mask = surface(modelEdge, modelEdge);
    try {
      const rgba = mask.context.createImageData(modelEdge, modelEdge);
      for (let pixel = 0; pixel < alpha.length; pixel++) rgba.data[pixel * 4 + 3] = alpha[pixel];
      mask.context.putImageData(rgba, 0, 0);
      context.save();
      context.globalCompositeOperation = "destination-in";
      context.drawImage(mask.canvas, 0, 0, canvas.width, canvas.height);
      context.restore();
    } finally {
      clearCanvas(mask.canvas);
    }
  } catch (error) {
    throw new Error(`AI background removal failed. ${error instanceof Error ? error.message : "Try again or continue without AI."}`);
  }
}

function boundsFor(source: CanvasImageSource, width: number, height: number): Rect | null {
  const scale = Math.min(1, 480 / Math.max(width, height));
  const sample = surface(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)), true);
  try {
    sample.context.drawImage(source, 0, 0, sample.canvas.width, sample.canvas.height);
    const rect = getVisibleBounds(sample.context.getImageData(0, 0, sample.canvas.width, sample.canvas.height).data,
      sample.canvas.width, sample.canvas.height);
    if (!rect) return null;
    const sx = width / sample.canvas.width;
    const sy = height / sample.canvas.height;
    // Include a narrow transition around the measured foreground.
    const x = Math.max(0, Math.floor((rect.x - 1) * sx));
    const y = Math.max(0, Math.floor((rect.y - 1) * sy));
    return { x, y, width: Math.min(width, Math.ceil((rect.x + rect.width + 1) * sx)) - x, height: Math.min(height, Math.ceil((rect.y + rect.height + 1) * sy)) - y };
  } finally {
    clearCanvas(sample.canvas);
  }
}

async function drawBackground(canvas: Surface, context: Context, config: StudioConfig, backdrop?: Blob) {
  if (config.background === "transparent") return;
  context.fillStyle = { color: config.color, black: "#000000", white: "#ffffff", image: "#ffffff" }[config.background];
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (config.background === "image" && backdrop) {
    await decode(backdrop, async (bitmap, width, height) => {
      const rect = coverRect(width, height, canvas.width, canvas.height);
      context.drawImage(bitmap, rect.x, rect.y, rect.width, rect.height);
    });
  }
}

async function drawWatermark(canvas: Surface, context: Context, config: StudioConfig, logo?: Blob) {
  if (config.watermark === "none") return;
  const pad = Math.min(config.watermarkPadding, Math.min(canvas.width, canvas.height) * 0.25);
  const [vertical, horizontal] = config.watermarkPosition.split("-");
  function place(width: number, height: number) {
    const x = horizontal === "left" ? pad + width / 2 : horizontal === "right" ? canvas.width - pad - width / 2 : canvas.width / 2;
    const y = vertical === "top" ? pad + height / 2 : vertical === "bottom" ? canvas.height - pad - height / 2 : canvas.height / 2;
    context.translate(x, y);
  }
  context.save();
  context.globalAlpha = config.watermarkOpacity / 100;
  try {
    if (config.watermark === "text") {
      const maxWidth = canvas.width - pad * 2;
      const fontSize = Math.min(config.watermarkSize, Math.max(1, canvas.height - pad * 2));
      context.font = `600 ${fontSize}px sans-serif`;
      const textWidth = Math.min(context.measureText(config.watermarkText).width, maxWidth);
      place(textWidth, fontSize);
      context.rotate(config.watermarkRotation * Math.PI / 180);
      context.fillStyle = config.watermarkColor;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(config.watermarkText, 0, 0, maxWidth);
    } else if (logo) {
      await decode(logo, async (bitmap, width, height) => {
        const scale = Math.min((canvas.width - pad * 2) * config.logoScale / 100 / width, (canvas.height - pad * 2) / height);
        const w = width * scale;
        const h = height * scale;
        place(w, h);
        context.drawImage(bitmap, -w / 2, -h / 2, w, h);
      });
    }
  } finally {
    context.restore();
  }
}

async function encodeResult(canvas: Surface, config: StudioConfig, signal?: AbortSignal) {
  const mime = `image/${config.format}`;
  if (config.format === "png") return { blob: await encode(canvas, mime) };
  const quality = config.originalQuality ? 1 : config.quality / 100;
  const first = await encode(canvas, mime, quality);
  const target = config.targetKiB * 1024;
  if (!target || first.size <= target) return { blob: first };

  let smallest = first;
  let match: Blob | undefined;
  let low = Math.min(0.22, quality);
  let high = quality;
  for (let attempt = 0; attempt < 5 && high - low > 0.005; attempt++) {
    signal?.throwIfAborted();
    const setting = attempt === 0 ? low : (low + high) / 2;
    const candidate = await encode(canvas, mime, setting);
    if (candidate.size < smallest.size) smallest = candidate;
    if (candidate.size <= target) {
      match = candidate;
      low = setting;
    } else {
      high = setting;
      if (attempt === 0) break;
    }
  }
  return {
    blob: match ?? smallest,
    warning: match ? undefined : `The ${config.targetKiB.toLocaleString("en-US")} KB target could not be met at these dimensions.`,
  };
}

export async function processStudioImage(request: StudioRequest, report: (progress: StudioProgress) => void, signal?: AbortSignal): Promise<StudioOutput> {
  const { config } = request;
  if (config.format === "jpeg" && config.background === "transparent") throw new Error("Choose an opaque background for JPG.");
  if (config.background === "image" && !request.background) throw new Error("Choose a replacement background image.");
  if (config.watermark === "logo" && !request.logo) throw new Error("Choose a watermark logo.");
  if (config.watermark === "text" && !config.watermarkText.trim()) throw new Error("Enter the watermark text.");
  if (config.ai && typeof document !== "undefined") throw new Error("AI background removal is unavailable in this browser. Continue without AI or try a current browser.");
  const copyOriginal = config.originalQuality && !config.stripMetadata && !request.normalize && request.format === config.format
    && config.sizing === "original" && !config.ai && config.rotation === 0 && config.watermark === "none"
    && !config.centerForeground && config.scale === 100 && !config.padding && !config.offsetX && !config.offsetY
    && (config.background === "transparent" || request.format === "jpeg") && !config.targetKiB;

  report({ text: copyOriginal ? "Keeping the original image bytes…" : "Decoding and orienting image…" });
  if (copyOriginal && Math.max(request.width, request.height) <= studioLimits.outputEdge
    && request.width * request.height <= studioLimits.outputPixels) return { blob: request.source, thumbnail: request.thumbnail, width: request.width, height: request.height, format: config.format, aiApplied: false };

  return decode(request.source, async (decoded, sourceWidth, sourceHeight) => {
    if (sourceWidth !== request.width || sourceHeight !== request.height) throw new Error("The browser decoded inconsistent image dimensions.");
    const sideways = config.rotation % 180 !== 0;
    const width = sideways ? sourceHeight : sourceWidth;
    const height = sideways ? sourceWidth : sourceHeight;
    if (width * height > studioLimits.inputPixels) throw new Error("The image exceeds the processing limit.");

    let rotated: Surface | undefined;
    let output: Surface | undefined;
    try {
      let source = decoded;
      if (config.rotation || config.ai) {
        const stage = surface(width, height);
        rotated = stage.canvas;
        stage.context.translate(width / 2, height / 2);
        stage.context.rotate(config.rotation * Math.PI / 180);
        stage.context.drawImage(decoded, -sourceWidth / 2, -sourceHeight / 2);
        stage.context.resetTransform();
        if (config.ai) await applyMask(stage.canvas, stage.context, report);
        source = stage.canvas;
      }
      signal?.throwIfAborted();
      report({ text: "Composing the output canvas…" });
      const foreground = config.centerForeground || config.ai ? boundsFor(source, width, height) : null;
      if (config.ai && !foreground) throw new Error("AI could not find a visible foreground. Try a different photo or continue without AI.");
      const bounds = config.centerForeground && foreground ? foreground : { x: 0, y: 0, width, height };
      const { inner, draw, width: outWidth, height: outHeight } = planComposition(width, height, bounds, config);
      const rendered = surface(outWidth, outHeight);
      output = rendered.canvas;
      const context = rendered.context;
      await drawBackground(output, context, config, request.background);
      context.save();
      context.beginPath();
      context.rect(inner.x, inner.y, inner.width, inner.height);
      context.clip();
      context.drawImage(source, bounds.x, bounds.y, bounds.width, bounds.height, draw.x, draw.y, draw.width, draw.height);
      context.restore();
      clearCanvas(rotated);
      rotated = undefined;
      await drawWatermark(output, context, config, request.logo);
      signal?.throwIfAborted();
      report({ text: config.targetKiB && config.format !== "png" ? "Encoding and checking the size target…" : "Encoding output…" });
      const result = await encodeResult(output, config, signal);
      if (result.blob.size > studioLimits.outputMiB * 1024 ** 2) throw new Error("This output exceeds the batch memory budget.");
      signal?.throwIfAborted();
      return { ...result, thumbnail: await preview(output), width: outWidth, height: outHeight, format: config.format, aiApplied: config.ai };
    } finally {
      clearCanvas(rotated);
      clearCanvas(output);
    }
  });
}
