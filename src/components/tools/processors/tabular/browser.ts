import { tableLimits, type Delimiter, type TableSheet } from "./delimited";
import type { Dataset, Operation, runOperations } from "./cleaner";
import type { TableJob } from "./worker";

function run<T>(job: TableJob, signal?: AbortSignal) {
  return new Promise<T>((resolve, reject) => {
    signal?.throwIfAborted();
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "business-tables" });
    const timeout = setTimeout(() => {
      finish();
      reject(new Error(job.kind === "regex" ? "This expression took too long. Use a simpler pattern." : "The table operation took too long. Try a smaller worksheet."));
    }, job.kind === "regex" ? 800 : 12_000);
    function finish() {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
      worker.terminate();
    }
    function abort() {
      finish();
      reject(signal?.reason);
    }
    signal?.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<{ result?: T; error?: string }>) => {
      finish();
      if (data.error || data.result === undefined) reject(new Error(data.error ?? "The operation did not return a result."));
      else resolve(data.result);
    };
    worker.onerror = () => {
      finish();
      reject(new Error("The table worker stopped unexpectedly."));
    };
    try {
      worker.postMessage(job, job.kind === "import" ? [job.source.bytes] : []);
    } catch (error) {
      finish();
      reject(error);
    }
  });
}

export async function importTable(file: File, delimiter?: Delimiter, signal?: AbortSignal) {
  if (!file.size || file.size > tableLimits.bytes) throw new Error("Choose a non-empty file up to 5 MiB.");
  const source = { name: file.name, bytes: await file.arrayBuffer(), delimiter };
  if (typeof Worker === "function") return run<TableSheet[]>({ kind: "import", source }, signal);
  if (/\.xlsx$/i.test(file.name)) throw new Error("This browser needs Web Workers to import XLSX. Choose CSV or TSV.");
  return (await import("./import")).readTables(source);
}

export function validatePattern(pattern: string, values: string[], signal?: AbortSignal) {
  if (!pattern || pattern.length > 120) throw new Error("Enter an expression between 1 and 120 characters.");
  if (typeof Worker !== "function") throw new Error("A worker-capable browser is needed for custom expressions.");
  return run<boolean[]>({ kind: "regex", pattern, values }, signal);
}


export async function transformTable(table: Dataset, operations: Operation[], signal?: AbortSignal) {
  if (typeof Worker === "function") return run<ReturnType<typeof runOperations>>({ kind: "operations", table, operations }, signal);
  signal?.throwIfAborted();
  return (await import("./cleaner")).runOperations(table, operations);
}
