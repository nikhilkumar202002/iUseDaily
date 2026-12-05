import { readTables, type TableSource } from "./import";
import { runOperations, type Dataset, type Operation } from "./cleaner";

export type TableJob =
  | { kind: "import"; source: TableSource }
  | { kind: "operations"; table: Dataset; operations: Operation[] }
  | { kind: "regex"; pattern: string; values: string[] };

self.addEventListener("message", async ({ data }: MessageEvent<TableJob>) => {
  try {
    if (data.kind === "import") self.postMessage({ result: await readTables(data.source) });
    else if (data.kind === "operations") self.postMessage({ result: runOperations(data.table, data.operations) });
    else {
      const regex = new RegExp(data.pattern, "u");
      const cache = new Map<string, boolean>();
      const result = data.values.map((value) => {
        const existing = cache.get(value);
        if (existing !== undefined) return existing;
        const valid = value.length <= 2048 && regex.test(value);
        cache.set(value, valid);
        return valid;
      });
      self.postMessage({ result });
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "The file could not be read." });
  }
});
