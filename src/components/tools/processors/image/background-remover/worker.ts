import { coverRect, modelEdge, previewEdge } from "./settings";
import type { BackgroundChoice, RemovalMessage, RemovalRequest } from "./settings";
import { segmentImage } from "./segmentation";

let busy = false;

function send(message: RemovalMessage) {
  self.postMessage(message);
}

function createCanvas(width: number, height: number, read = false) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: read });
  if (!context) throw new Error("Could not allocate an image canvas. Try a smaller image.");
  return { canvas, context };
}

async function preview(source: OffscreenCanvas) {
  const scale = Math.min(1, previewEdge / Math.max(source.width, source.height));
  const { canvas, context } = createCanvas(Math.max(1, Math.round(source.width * scale)), Math.max(1, Math.round(source.height * scale)));
  try {
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return await canvas.convertToBlob({ type: "image/png" });
  } finally {
    canvas.width = canvas.height = 0;
  }
}

async function remove(request: Extract<RemovalRequest, { kind: "remove" }>) {
  const bitmap = await createImageBitmap(request.source, { imageOrientation: "from-image" });
  try {
    if (bitmap.width !== request.width || bitmap.height !== request.height) {
      throw new Error("The browser decoded inconsistent image dimensions. Try saving a new copy of the image.");
    }
    const alpha = await segmentImage(bitmap, send);
    send({ kind: "encoding" });
    const { canvas, context } = createCanvas(bitmap.width, bitmap.height);
    const mask = createCanvas(modelEdge, modelEdge);
    try {
      const rgba = mask.context.createImageData(modelEdge, modelEdge);
      for (let pixel = 0; pixel < alpha.length; pixel++) rgba.data[pixel * 4 + 3] = alpha[pixel];
      mask.context.putImageData(rgba, 0, 0);
      context.drawImage(bitmap, 0, 0);
      context.globalCompositeOperation = "destination-in";
      context.imageSmoothingQuality = "high";
      context.drawImage(mask.canvas, 0, 0, bitmap.width, bitmap.height);
      const output = await canvas.convertToBlob({ type: "image/png" });
      send({ kind: "done", output, preview: await preview(canvas) });
    } finally {
      canvas.width = canvas.height = mask.canvas.width = mask.canvas.height = 0;
    }
  } finally {
    bitmap.close();
  }
}

async function flatten(cutout: Blob, background: BackgroundChoice) {
  send({ kind: "encoding" });
  const image = await createImageBitmap(cutout);
  try {
    const { canvas, context } = createCanvas(image.width, image.height);
    try {
      context.fillStyle = "color" in background ? background.color : "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      if ("image" in background) {
        const backdrop = await createImageBitmap(background.image, { imageOrientation: "from-image" });
        try {
          const rect = coverRect(backdrop.width, backdrop.height, canvas.width, canvas.height);
          context.drawImage(backdrop, rect.x, rect.y, rect.width, rect.height);
        } finally {
          backdrop.close();
        }
      }
      context.drawImage(image, 0, 0);
      send({ kind: "done", output: await canvas.convertToBlob({ type: "image/png" }) });
    } finally {
      canvas.width = canvas.height = 0;
    }
  } finally {
    image.close();
  }
}

self.addEventListener("message", async ({ data }: MessageEvent<RemovalRequest>) => {
  if (busy) return;
  busy = true;
  try {
    if (typeof OffscreenCanvas !== "function" || typeof createImageBitmap !== "function" || typeof WebAssembly !== "object") {
      throw new Error("This browser does not support local AI background removal. Try a current version of Chrome, Firefox or Safari.");
    }
    if (data.kind === "remove") await remove(data);
    else await flatten(data.cutout, data.background);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const memoryError = /memory|allocation|resource exhausted/i.test(message) || error instanceof RangeError;
    const deviceError = /WebAssembly|SIMD|backend|runtime|dynamically imported module|module script/i.test(message);
    send({
      kind: "error",
      message: memoryError
        ? "The browser ran out of memory. Close other tabs or try a smaller image."
        : deviceError
          ? "Could not start the local AI runtime. Check your connection and try again in a current browser."
          : message || "Could not process this image. Try another image.",
    });
  } finally {
    busy = false;
  }
});
