import { encodeCanvas, readImageHeader, withDecodedImage, type ImageHeader } from "../image/raster-input";

export { encodeCanvas, readImageHeader, withDecodedImage } from "../image/raster-input";

export const imagePdfLimits = {
  maxFiles: 30,
  maxFileMB: 25,
  maxTotalMB: 60,
  maxImagePixels: 20_000_000,
  maxTotalPixels: 72_000_000,
  maxEdge: 12_000,
};

export const imagePdfAccept = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

const mb = 1024 * 1024;

export type InspectedImage = ImageHeader & {
  file: File;
  fingerprint: string;
  previewUrl: string;
};

export function checkImageDimensions(width: number, height: number, remainingPixels: number) {
  const { maxImagePixels, maxEdge, maxTotalPixels } = imagePdfLimits;
  if (width * height > maxImagePixels || Math.max(width, height) > maxEdge) {
    throw new Error(`Images can be up to ${maxImagePixels / 1_000_000} MP and ${maxEdge.toLocaleString("en-US")} pixels per side.`);
  }
  if (width * height > remainingPixels) {
    throw new Error(`The collection can contain up to ${maxTotalPixels / 1_000_000} MP total.`);
  }
}

export async function inspectImageFile(
  file: File,
  selection: { remainingBytes: number; remainingPixels: number; fingerprints: ReadonlySet<string> },
): Promise<InspectedImage> {
  const { maxFileMB, maxTotalMB } = imagePdfLimits;
  if (!file.size) throw new Error("The file is empty.");
  if (file.size > maxFileMB * mb) throw new Error(`Each image can be up to ${maxFileMB} MB.`);

  const bytes = await file.arrayBuffer();
  const header = readImageHeader(bytes);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  if (selection.fingerprints.has(fingerprint)) throw new Error("This image has already been added.");
  if (file.size > selection.remainingBytes) throw new Error(`The collection can be up to ${maxTotalMB} MB total.`);
  checkImageDimensions(header.width, header.height, selection.remainingPixels);

  return withDecodedImage(file, header.format, async (image) => {
    const { naturalWidth: width, naturalHeight: height } = image;
    checkImageDimensions(width, height, selection.remainingPixels);
    const scale = Math.min(1, 320 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    try {
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("The browser could not create an image preview.");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const thumbnail = await encodeCanvas(canvas, "image/jpeg", 0.8);
      return {
        ...header,
        file,
        width,
        height,
        normalize: header.normalize || header.width !== width || header.height !== height,
        fingerprint,
        previewUrl: URL.createObjectURL(thumbnail),
      };
    } finally {
      canvas.width = canvas.height = 0;
    }
  });
}
