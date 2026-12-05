import type { StudioOutput, StudioProgress, StudioRequest } from "./pipeline";

type WorkerEvent =
  | { progress: StudioProgress }
  | { output: StudioOutput }
  | { error: string };

export function createStudioProcessor() {
  let worker: Worker | undefined;
  let useWorker = typeof Worker === "function" && typeof OffscreenCanvas === "function" && typeof createImageBitmap === "function";
  let fallback: typeof import("./pipeline") | undefined;

  function close() {
    worker?.terminate();
    worker = undefined;
  }

  async function process(request: StudioRequest, report: (progress: StudioProgress) => void, signal: AbortSignal) {
    signal.throwIfAborted();
    if (useWorker) {
      try {
        worker ??= new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "product-image-studio" });
        const active = worker;
        return await new Promise<StudioOutput>((resolve, reject) => {
          function cleanup() {
            signal.removeEventListener("abort", abort);
            active.onmessage = active.onerror = active.onmessageerror = null;
          }
          function abort() {
            cleanup();
            close();
            reject(signal.reason);
          }
          function crashed() {
            cleanup();
            if (!request.config.ai) useWorker = false;
            close();
            reject(new Error("The processing worker stopped. Try again with a smaller image."));
          }
          signal.addEventListener("abort", abort, { once: true });
          active.onerror = active.onmessageerror = crashed;
          active.onmessage = ({ data }: MessageEvent<WorkerEvent>) => {
            if ("progress" in data) {
              report(data.progress);
              return;
            }
            cleanup();
            if ("output" in data) resolve(data.output);
            else {
              if (request.config.ai) close();
              reject(new Error(data.error));
            }
          };
          try {
            active.postMessage(request);
          } catch {
            crashed();
          }
        });
      } catch (error) {
        if (worker || request.config.ai || signal.aborted) throw error;
        useWorker = false;
      }
    }
    fallback ??= await import("./pipeline");
    return fallback.processStudioImage(request, report, signal);
  }

  return { process, close };
}
