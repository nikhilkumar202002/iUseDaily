import type { RemovalMessage, RemovalRequest } from "./settings";

export function createBackgroundWorker() {
  return new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "image-background-remover" });
}

export function runBackgroundWorker(
  worker: Worker,
  message: RemovalRequest,
  onMessage: (data: RemovalMessage) => void,
  onError: () => void,
) {
  worker.onmessage = (event: MessageEvent<RemovalMessage>) => onMessage(event.data);
  worker.onerror = onError;
  worker.onmessageerror = onError;
  worker.postMessage(message);
}
