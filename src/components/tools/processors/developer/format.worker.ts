import { formatErrorMessage, runFormat, type FormatJob } from "./format";

self.addEventListener("message", async ({ data }: MessageEvent<FormatJob>) => {
  try {
    self.postMessage({ result: await runFormat(data) });
  } catch (error) {
    self.postMessage({ error: formatErrorMessage(error) });
  }
});
