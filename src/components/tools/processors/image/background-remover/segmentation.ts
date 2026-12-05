import type * as Ort from "onnxruntime-web";
import { maskAlpha, modelBytes, modelEdge, modelPath, runtimePath, type RemovalMessage } from "./settings";

export type SegmentationProgress = Extract<RemovalMessage, { kind: "download" | "initializing" | "segmenting" }>;
type ProgressCallback = (message: SegmentationProgress) => void;

type Backend = "WebGPU" | "WASM";
type Runtime = typeof Ort;
type Session = { backend: Backend; runtime: Runtime; model: Ort.InferenceSession };
let session: Session | undefined;
let weights: Uint8Array<ArrayBuffer> | undefined;
async function downloadModel(send: ProgressCallback) {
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

async function initialize(backend: Backend, bytes: Uint8Array<ArrayBuffer>, send: ProgressCallback): Promise<Session> {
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

function prepareTensor(bitmap: CanvasImageSource) {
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

async function predict(active: Session, data: Float32Array, send: ProgressCallback) {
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

export async function segmentImage(bitmap: CanvasImageSource, send: ProgressCallback) {
  const bytes = await downloadModel(send);
  const input = prepareTensor(bitmap);
  // JSPI powers the smaller WebGPU build. Other browsers use the independent WASM build.
  const supportsGpu = "gpu" in navigator && "Suspending" in WebAssembly && "promising" in WebAssembly;
  if (session?.backend === "WebGPU" || (!session && supportsGpu)) {
    try {
      session ??= await initialize("WebGPU", bytes, send);
      return await predict(session, input, send);
    } catch {
      await session?.model.release().catch(() => {});
      session = undefined;
    }
  }
  session ??= await initialize("WASM", bytes, send);
  return predict(session, input, send);
}

