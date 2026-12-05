import type { ProcessingResult, SplitOutputFile } from "../../shared/types";
import { formatBytes } from "../other/other-utils";
import { parsePageSelection } from "./split-pdf";

import { loadBrowserPdf } from "./pdfjs-browser";

export type ImageOutputFormat = "png" | "jpg";
export type ImageQualityTier = "standard" | "high" | "maximum";
export type PageSelectionMode = "all" | "custom";

export interface PdfToImageOptions {
  format: ImageOutputFormat;
  quality: ImageQualityTier;
  pageMode: PageSelectionMode;
  customPages?: string;
  outputBaseName?: string;
  onProgress?: (percent: number, stepMessage: string) => void;
}

export interface QualityProfile {
  id: ImageQualityTier;
  name: string;
  scale: number;
  dpiLabel: string;
  jpegQuality: number;
  description: string;
}

export const QUALITY_PROFILES: Record<ImageQualityTier, QualityProfile> = {
  standard: {
    id: "standard",
    name: "Standard",
    scale: 1.5,
    dpiLabel: "~108 DPI",
    jpegQuality: 0.8,
    description: "Ideal for everyday screen viewing, mobile devices, and fast sharing.",
  },
  high: {
    id: "high",
    name: "High",
    scale: 2.0,
    dpiLabel: "~150 DPI",
    jpegQuality: 0.9,
    description: "Crisp vector curves and sharp text. Recommended for presentations and documents.",
  },
  maximum: {
    id: "maximum",
    name: "Maximum",
    scale: 3.0,
    dpiLabel: "~300 DPI",
    jpegQuality: 0.96,
    description: "Print-quality ultra-high resolution with maximum visual fidelity.",
  },
};

/**
 * Converts PDF pages into PNG or JPG images in the browser using pdfjs-dist and HTML5 Canvas API.
 */
export async function convertPdfToImages(
  file: File,
  options: PdfToImageOptions
): Promise<ProcessingResult> {
  const { format, quality, pageMode, customPages = "", outputBaseName, onProgress } = options;
  const profile = QUALITY_PROFILES[quality];

  onProgress?.(5, "Loading PDF document in browser memory...");
  const { document: pdfDoc, loadingTask } = await loadBrowserPdf(file, "converting");

  const totalDocPages = pdfDoc.numPages;
  if (totalDocPages === 0) {
    await loadingTask.destroy().catch(() => {});
    throw new Error("This PDF document contains no readable pages.");
  }

  // Determine target pages to render (1-based page numbers)
  let targetPages: number[] = [];
  if (pageMode === "all") {
    for (let i = 1; i <= totalDocPages; i++) targetPages.push(i);
  } else {
    const parsed = parsePageSelection(customPages, totalDocPages);
    if (!parsed.valid) {
      await loadingTask.destroy().catch(() => {});
      throw new Error(parsed.error || "Invalid page selection.");
    }
    targetPages = parsed.pages;
  }

  const mimeType = format === "png" ? "image/png" : "image/jpeg";
  const fileExtension = format === "png" ? "png" : "jpg";
  const rawBase = outputBaseName?.trim() || file.name.replace(/\.pdf$/i, "");
  const baseName = rawBase.replace(/\.pdf$/i, "");

  const rendered: { name: string; blob: Blob; dimensions: { width: number; height: number } }[] = [];
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  let totalOutputBytes = 0;

  try {
    for (let i = 0; i < targetPages.length; i++) {
      const pageNum = targetPages[i];
      const percent = Math.round(10 + ((i + 1) / targetPages.length) * 75);
      onProgress?.(percent, `Rendering page ${pageNum} of ${totalDocPages} (${i + 1}/${targetPages.length})...`);

      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: profile.scale });

      // Create isolated canvas per page to prevent memory retention
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      try {
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not initialize the image canvas.");
        await page.render({ canvas, canvasContext: ctx, viewport, background: format === "jpg" ? "#ffffff" : undefined }).promise;

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (image) => image ? resolve(image) : reject(new Error(`Could not encode page ${pageNum}.`)),
            mimeType,
            format === "jpg" ? profile.jpegQuality : undefined,
          );
        });
        const name = `${baseName}-page-${pageNum}.${fileExtension}`;
        rendered.push({ name, blob, dimensions: { width: canvas.width, height: canvas.height } });
        totalOutputBytes += blob.size;
        if (targetPages.length > 1) zip.file(name, await blob.arrayBuffer());
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }
    }
  } finally {
    await loadingTask.destroy().catch(() => {});
  }

  let zipBlob: Blob | undefined;
  if (rendered.length > 1) {
    onProgress?.(90, "Compressing images into ZIP archive...");
    zipBlob = await zip.generateAsync({ type: "blob" });
  }
  onProgress?.(100, "Done!");
  const outputFiles: SplitOutputFile[] = rendered.map(({ name, blob, dimensions }) => {
    const url = URL.createObjectURL(blob);
    return {
      name,
      size: blob.size,
      formattedSize: formatBytes(blob.size),
      pageCount: 1,
      downloadUrl: url,
      previewUrl: url,
      dimensions,
    };
  });
  const [first] = outputFiles;
  if (!zipBlob) {
    return {
      fileName: first.name,
      fileSize: first.size,
      formattedSize: first.formattedSize,
      downloadUrl: first.downloadUrl,
      previewUrl: first.previewUrl,
      outputFiles,
      itemCount: 1,
      pageCount: 1,
      meta: {
        format,
        quality,
        width: first.dimensions?.width || 0,
        height: first.dimensions?.height || 0,
        pagesConverted: 1,
      },
    };
  }

  const zipUrl = URL.createObjectURL(zipBlob);
  const zipFileName = `${baseName}-${format}-images.zip`;
  return {
    fileName: zipFileName,
    fileSize: zipBlob.size,
    formattedSize: formatBytes(zipBlob.size),
    downloadUrl: zipUrl,
    zipUrl,
    zipFileName,
    outputFiles,
    itemCount: outputFiles.length,
    pageCount: targetPages.length,
    meta: {
      format,
      quality,
      totalImages: outputFiles.length,
      totalUncompressedSize: totalOutputBytes,
    },
  };
}
