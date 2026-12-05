import { processStudioImage, type StudioRequest } from "./pipeline";

self.addEventListener("message", async ({ data }: MessageEvent<StudioRequest>) => {
  try {
    const output = await processStudioImage(data, (progress) => self.postMessage({ progress }));
    self.postMessage({ output });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "Could not process this image." });
  }
});
