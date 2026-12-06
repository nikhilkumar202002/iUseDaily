import { runRegex, type RegexJob } from "./regex";

self.addEventListener("message", ({ data }: MessageEvent<RegexJob>) => {
  try {
    self.postMessage({ result: runRegex(data) });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "The expression could not be run." });
  }
});
