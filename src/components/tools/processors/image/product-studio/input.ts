import { encodeCanvas, readImageHeader, withDecodedImage, type ImageHeader } from "../raster-input";
import { studioLimits } from "./settings";

export type StudioInput = {
  file: File;
  blob: Blob;
  thumbnail: Blob;
  width: number;
  height: number;
  format: ImageHeader["format"];
  normalize: boolean;
  fingerprint?: string;
};

export async function prepareStudioInput(
  file: File,
  options: { remainingPixels?: number; duplicates?: ReadonlySet<string>; auxiliary?: boolean } = {},
): Promise<StudioInput> {
  if (!file.size) throw new Error("The file is empty.");
  if (file.size > studioLimits.fileMiB * 1024 ** 2) throw new Error(`Each file can be up to ${studioLimits.fileMiB} MB.`);
  const bytes = await file.arrayBuffer();
  const header = readImageHeader(bytes);
  const max = options.auxiliary ? studioLimits.auxiliaryPixels : studioLimits.inputPixels;

  function validate(width: number, height: number) {
    if (!width || !height || width * height > max || Math.max(width, height) > studioLimits.inputEdge) {
      throw new Error(`Use an image up to ${max / 1e6} MP and ${studioLimits.inputEdge.toLocaleString("en-US")} pixels per side.`);
    }
    if (width * height > (options.remainingPixels ?? Infinity)) {
      throw new Error(`The batch is limited to ${studioLimits.collectionPixels / 1e6} megapixels total.`);
    }
  }

  let fingerprint: string | undefined;
  if (options.duplicates) {
    if (!crypto.subtle) throw new Error("Open this tool over HTTPS or localhost to check for duplicate images.");
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    if (options.duplicates.has(fingerprint)) throw new Error("This image is already in the batch.");
  }
  validate(header.width, header.height);
  return withDecodedImage(file, header.format, async (image) => {
    const { naturalWidth: width, naturalHeight: height } = image;
    validate(width, height);
    const scale = Math.min(1, 480 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    try {
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not allocate a preview. Try a smaller image.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return {
        file, width, height, format: header.format, fingerprint,
        normalize: header.normalize || width !== header.width || height !== header.height,
        blob: file.slice(0, file.size, `image/${header.format}`), thumbnail: await encodeCanvas(canvas, "image/png"),
      };
    } finally {
      canvas.width = canvas.height = 0;
    }
  });
}
