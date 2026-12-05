import type * as Ort from "onnxruntime-web";
import { coverRect, maskAlpha, modelBytes, modelEdge, modelPath, previewEdge, runtimePath } from "./settings";
import type { BackgroundChoice, RemovalMessage, RemovalRequest } from "./settings";

type Backend = "WebGPU" | "WASM";
type Runtime = typeof Ort;
type Session = { backend: Backend; runtime: Runtime; model: Ort.InferenceSession };
let session: Session | undefined;
let weights: Uint8Array<ArrayBuffer> | undefined;
let busy = false;

function send(message: RemovalMessage) {
  self.postMessage(message);
}

async function downloadModel() {
  if (weights) return weights;
  send({ kind: "download", received: 0, total: modelBytes });
  try {
    const response = await fetch(modelPath, { credentials: "same-origin", redirect: "error" });
    if (!response.ok) throw new Error("Model unavailable");
    const reader = response.body?.getReader();
    if (!reader) {
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length !== modelBytes) throw new Error("Unexpected model length");
      weights = bytes;
      send({ kind: "download", received: modelBytes, total: modelBytes });
      return weights;
    }

    const bytes = new Uint8Array(modelBytes);
    let offset = 0;
    try {
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes.set(chunk.value, offset);
        offset += chunk.value.length;
        send({ kind: "download", received: offset, total: modelBytes });
      }
    } catch (error) {
      await reader.cancel().catch(() => {});
      throw error;
    } finally {
      reader.releaseLock();
    }
    if (offset !== modelBytes) throw new Error("Incomplete model");
    weights = bytes;
    return weights;
  } catch {
    throw new Error("Could not download the AI model. Check your connection and try again.");
  }
}

async function initialize(backend: Backend, bytes: Uint8Array<ArrayBuffer>): Promise<Session> {
  send({ kind: "initializing", backend });
  const gpu = backend === "WebGPU";
  const runtimeUrl = `${self.location.origin}${runtimePath}${gpu ? "ort.jspi.min.mjs" : "ort.wasm.min.mjs"}`;
  const runtime: Runtime = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ runtimeUrl);
  runtime.env.wasm.wasmPaths = `${self.location.origin}${runtimePath}`;
  runtime.env.wasm.numThreads = 1;
  runtime.env.wasm.proxy = false;
  return {
    backend,
    runtime,
    model: await runtime.InferenceSession.create(bytes, {
      executionProviders: [gpu ? "webgpu" : "wasm"],
      graphOptimizationLevel: "all",
    }),
  };
}

function createCanvas(width: number, height: number, read = false) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: read });
  if (!context) throw new Error("Could not allocate an image canvas. Try a smaller image.");
  return { canvas, context };
}

function prepareTensor(bitmap: ImageBitmap) {
  const { canvas, context } = createCanvas(modelEdge, modelEdge, true);
  try {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, modelEdge, modelEdge);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, modelEdge, modelEdge);
    const { data } = context.getImageData(0, 0, modelEdge, modelEdge);
    const mean = [0.485, 0.456, 0.406];
    const deviation = [0.229, 0.224, 0.225];
    const pixels = modelEdge ** 2;
    let max = 1;
    for (let offset = 0; offset < data.length; offset += 4) {
      max = Math.max(max, data[offset], data[offset + 1], data[offset + 2]);
    }
    const tensorData = new Float32Array(pixels * 3);
    for (let channel = 0; channel < 3; channel++) {
      for (let pixel = 0; pixel < pixels; pixel++) {
        tensorData[channel * pixels + pixel] = (data[pixel * 4 + channel] / max - mean[channel]) / deviation[channel];
      }
    }
    return tensorData;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

async function predict(active: Session, data: Float32Array) {
  send({ kind: "segmenting", backend: active.backend });
  const tensor = new active.runtime.Tensor("float32", data, [1, 3, modelEdge, modelEdge]);
  const maskName = active.model.outputNames[0];
  try {
    const outputs = await active.model.run({ [active.model.inputNames[0]]: tensor }, [maskName]);
    const mask = outputs[maskName];
    try {
      const values = await mask.getData();
      if (!(values instanceof Float32Array) || values.length !== modelEdge ** 2) {
        throw new Error("Unexpected shape for the foreground mask.");
      }
      return maskAlpha(values);
    } finally {
      for (const output of Object.values(outputs)) output.dispose();
    }
  } finally {
    tensor.dispose();
  }
}

async function segment(bitmap: ImageBitmap) {
  const bytes = await downloadModel();
  const input = prepareTensor(bitmap);
  // JSPI powers the smaller WebGPU build. Other browsers use the independent WASM build.
  const supportsGpu = "gpu" in navigator && "Suspending" in WebAssembly && "promising" in WebAssembly;
  if (session?.backend === "WebGPU" || (!session && supportsGpu)) {
    try {
      session ??= await initialize("WebGPU", bytes);
      return await predict(session, input);
    } catch {
      await session?.model.release().catch(() => {});
      session = undefined;
    }
  }
  session ??= await initialize("WASM", bytes);
  return predict(session, input);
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
    const alpha = await segment(bitmap);
    send({ kind: "encoding" });
    const { canvas, context } = createCanvas(bitmap.width, bitmap.height);
    const mask = createCanvas(modelEdge, modelEdge);
    try {
      const rgba = mask.context.createImageData(modelEdge, modelEdge);
      for (let pixel = 0; pixel < alpha.length; pixel++) rgba.data[pixel * 4 + 3] = alpha[pixel];
      mask.context.putImageData(rgba, 0, 0);
      context.drawImage(bitmap, 0, 0);
      context.globalCompositeOperation = "destination-in";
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
