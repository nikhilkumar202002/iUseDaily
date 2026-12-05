import type { PDFDocument } from "pdf-lib";
import type { ProcessingResult } from "../../shared/types";
import { formatBytes } from "../other/other-utils";
import { encodeCanvas, withDecodedImage, type InspectedImage } from "./image-input";

const mmToPoints = (mm: number) => mm * 72 / 25.4;
const pageDimensions = {
  a4: [mmToPoints(210), mmToPoints(297)],
  a3: [mmToPoints(297), mmToPoints(420)],
  a5: [mmToPoints(148), mmToPoints(210)],
  letter: [612, 792],
  legal: [612, 1008],
};

export const imagePdfMargins = { none: 0, small: 5, medium: 10, large: 20 };
export const imagePdfQuality = {
  high: { edge: 3200, jpeg: 0.9 },
  medium: { edge: 2200, jpeg: 0.78 },
  low: { edge: 1400, jpeg: 0.6 },
};
export const defaultImagePdfFilename = "iusedaily-images.pdf";

export type ImageToPdfOptions = {
  pageSize: keyof typeof pageDimensions | "original";
  orientation: "portrait" | "landscape" | "auto";
  fit: "contain" | "cover" | "original";
  margin: keyof typeof imagePdfMargins;
  quality: keyof typeof imagePdfQuality | "original";
  outputFilename: string;
  onProgress?: (percent: number, message: string) => void;
};

export type ImagePdfPage = Pick<InspectedImage, "file" | "format" | "width" | "height" | "normalize"> & {
  rotation: number;
};

export function sanitizePdfFilename(value: string) {
  const safe = value.normalize("NFC").replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "-").trim();
  const stripExtension = (name: string) => name.trimEnd().replace(/(?:\s*\.pdf)+$/i, "");
  const name = stripExtension(safe.replace(/[. ]+$/g, "")).replace(/^[. ]+|[. ]+$/g, "");
  let base = stripExtension(Array.from(name).slice(0, 60).join("")).replace(/[. ]+$/g, "");
  if (!base) return defaultImagePdfFilename;
  if (/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(base)) base = `_${base}`;
  return `${base}.pdf`;
}

export function getPageLayout(image: Pick<ImagePdfPage, "width" | "height" | "rotation">, options: ImageToPdfOptions) {
  const { rotation } = image;
  const sideways = rotation % 180 !== 0;
  const imageWidth = sideways ? image.height : image.width;
  const imageHeight = sideways ? image.width : image.height;
  const margin = mmToPoints(imagePdfMargins[options.margin]);
  const original = options.pageSize === "original";
  const [baseWidth, baseHeight] = options.pageSize === "original"
    ? [imageWidth + margin * 2, imageHeight + margin * 2]
    : pageDimensions[options.pageSize];
  const landscape = options.orientation === "auto" ? imageWidth > imageHeight : options.orientation === "landscape";
  const shortEdge = Math.min(baseWidth, baseHeight);
  const longEdge = Math.max(baseWidth, baseHeight);
  const keepOriginalOrientation = original && options.orientation === "auto";
  const [width, height] = keepOriginalOrientation ? [baseWidth, baseHeight]
    : landscape ? [longEdge, shortEdge] : [shortEdge, longEdge];

  const availableWidth = width - margin * 2;
  const availableHeight = height - margin * 2;
  const scales = [availableWidth / imageWidth, availableHeight / imageHeight];
  const scale = options.fit === "cover"
    ? Math.max(...scales)
    : Math.min(...scales, options.fit === "original" ? 1 : Infinity);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const left = (width - imageWidth * scale) / 2;
  const bottom = (height - imageHeight * scale) / 2;

  // PDF rotates around the image's lower-left corner, counterclockwise.
  const x = left + (rotation === 180 ? drawWidth : rotation === 270 ? drawHeight : 0);
  const y = bottom + (rotation === 90 ? drawWidth : rotation === 180 ? drawHeight : 0);
  return { width, height, margin, availableWidth, availableHeight, drawWidth, drawHeight, x, y };
}

async function encodeForPdf(image: ImagePdfPage, quality: ImageToPdfOptions["quality"]) {
  return withDecodedImage(image.file, image.format, async (decoded) => {
    const preset = quality === "original" ? undefined : imagePdfQuality[quality];
    const scale = preset ? Math.min(1, preset.edge / Math.max(image.width, image.height)) : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    try {
      const context = canvas.getContext("2d");
      if (!context) throw new Error("The browser could not prepare the image.");
      context.imageSmoothingQuality = "high";
      context.drawImage(decoded, 0, 0, canvas.width, canvas.height);

      // Preserve alpha. Opaque images can use JPEG in the smaller quality modes.
      let jpeg = Boolean(preset && image.format === "jpeg");
      if (preset && !jpeg) {
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
        jpeg = true;
        for (let alpha = 3; alpha < data.length; alpha += 4) {
          if (data[alpha] !== 255) {
            jpeg = false;
            break;
          }
        }
      }
      return await encodeCanvas(canvas, jpeg ? "image/jpeg" : "image/png", preset?.jpeg);
    } finally {
      canvas.width = canvas.height = 0;
    }
  });
}

async function embedImage(doc: PDFDocument, image: ImagePdfPage, quality: ImageToPdfOptions["quality"]) {
  if (quality === "original" && !image.normalize && image.format !== "webp") {
    const bytes = await image.file.arrayBuffer();
    try {
      return image.format === "jpeg" ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
    } catch {
      // A browser-decodable image can still be incompatible with the PDF embedder.
    }
  }

  const encoded = await encodeForPdf(image, quality);
  const bytes = await encoded.arrayBuffer();
  return encoded.type === "image/jpeg" ? doc.embedJpg(bytes) : doc.embedPng(bytes);
}

export async function convertImagesToPdf(
  images: ImagePdfPage[],
  options: ImageToPdfOptions,
  signal?: AbortSignal,
): Promise<ProcessingResult> {
  if (images.length === 0) throw new Error("Add at least one image.");
  const { onProgress } = options;
  onProgress?.(0, "Loading the PDF converter…");
  const { PDFDocument, rgb, degrees, pushGraphicsState, rectangle, clip, endPath, popGraphicsState } = await import("pdf-lib");
  signal?.throwIfAborted();
  const doc = await PDFDocument.create();
  onProgress?.(5, "PDF converter ready.");

  for (const [index, image] of images.entries()) {
    // Yield so completed-page progress can paint between CPU-heavy embeds.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    signal?.throwIfAborted();
    try {
      const embedded = await embedImage(doc, image, options.quality);
      await embedded.embed();
      const layout = getPageLayout(image, options);
      const page = doc.addPage([layout.width, layout.height]);
      page.drawRectangle({ x: 0, y: 0, width: layout.width, height: layout.height, color: rgb(1, 1, 1) });
      if (options.fit === "cover") {
        page.pushOperators(pushGraphicsState(), rectangle(layout.margin, layout.margin, layout.availableWidth, layout.availableHeight), clip(), endPath());
      }
      page.drawImage(embedded, {
        x: layout.x,
        y: layout.y,
        width: layout.drawWidth,
        height: layout.drawHeight,
        rotate: degrees(-image.rotation),
      });
      if (options.fit === "cover") page.pushOperators(popGraphicsState());
    } catch {
      throw new Error(`Could not add “${image.file.name}” to the PDF. Try a lower quality setting or remove the image and try again.`);
    }
    onProgress?.(5 + Math.round((index + 1) / images.length * 85), `Added ${index + 1} of ${images.length} images.`);
  }

  onProgress?.(95, "Saving the PDF…");
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  signal?.throwIfAborted();
  const bytes = await doc.save();
  signal?.throwIfAborted();
  const blob = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
  onProgress?.(100, "PDF ready.");
  return {
    fileName: sanitizePdfFilename(options.outputFilename),
    fileSize: blob.size,
    formattedSize: formatBytes(blob.size),
    downloadUrl: URL.createObjectURL(blob),
    itemCount: images.length,
    pageCount: doc.getPageCount(),
  };
}
