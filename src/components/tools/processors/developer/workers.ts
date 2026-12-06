/**
 * Terminable worker execution for expensive developer operations.
 * Each call starts a fresh worker, enforces a timeout and terminates the
 * worker when finished, cancelled or stuck (e.g. catastrophic backtracking).
 */

import type { FormatJob } from "./format";
import type { RegexJob, RegexResult } from "./regex";

function run<T>(create: () => Worker, message: unknown, timeoutMs: number, timeoutMessage: string, signal?: AbortSignal) {
  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const worker = create();
    const timer = setTimeout(() => {
      finish();
      reject(new Error(timeoutMessage));
    }, timeoutMs);
    function finish() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      worker.terminate();
    }
    function abort() {
      finish();
      reject(signal?.reason ?? new DOMException("Cancelled", "AbortError"));
    }
    signal?.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<{ result?: T; error?: string }>) => {
      finish();
      if (data.error !== undefined || data.result === undefined) reject(new Error(data.error ?? "The operation did not return a result."));
      else resolve(data.result);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      finish();
      reject(new Error("The background worker stopped unexpectedly."));
    };
    worker.postMessage(message);
  });
}

export function runRegexInWorker(job: RegexJob, signal?: AbortSignal) {
  if (typeof Worker !== "function") return Promise.reject(new Error("This browser does not support Web Workers, which are required to run expressions safely."));
  return run<RegexResult>(
    () => new Worker(new URL("./regex.worker.ts", import.meta.url), { type: "module", name: "developer-regex" }),
    job, 1500, "The expression took longer than 1.5 seconds and was stopped. It may cause catastrophic backtracking — simplify nested quantifiers such as (a+)+.", signal,
  );
}

export function formatInWorker(job: FormatJob, signal?: AbortSignal) {
  if (typeof Worker === "function") {
    return run<string>(
      () => new Worker(new URL("./format.worker.ts", import.meta.url), { type: "module", name: "developer-format" }),
      job, 15_000, "Formatting took longer than 15 seconds and was stopped. Try a smaller input.", signal,
    );
  }
  return import("./format").then(async ({ runFormat, formatErrorMessage }) => {
    try {
      return await runFormat(job);
    } catch (error) {
      throw new Error(formatErrorMessage(error));
    }
  });
}
