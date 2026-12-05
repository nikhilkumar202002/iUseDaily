import type { PDFDocument as PdfDocument } from "pdf-lib";
import type { ProcessingResult } from "../../shared/types";
import { formatBytes } from "../other/other-utils";

export type CompressionLevel = "basic" | "balanced" | "maximum";

export interface CompressionProfile {
  id: CompressionLevel;
  name: string;
  tagline: string;
  description: string;
  features: string[];
  browserSupported: boolean;
  limitationNotice?: string;
}

export const COMPRESSION_PROFILES: CompressionProfile[] = [
  {
    id: "basic",
    name: "Basic Optimization",
    tagline: "Pack PDF objects into streams",
    description: "Resaves the PDF using compressed object streams.",
    features: ["Packs PDF objects into streams", "Keeps document information such as title and author"],
    browserSupported: true,
  },
  {
    id: "balanced",
    name: "Balanced Optimization",
    tagline: "Stream packing and document information cleanup",
    description: "Packs PDF objects and clears selected document information fields.",
    features: ["Clears title, author, subject, and keywords", "Sets the creator and producer to iUseDaily"],
    browserSupported: true,
  },
  {
    id: "maximum",
    name: "Maximum Optimization",
    tagline: "Stream packing with existing form appearances",
    description: "Applies balanced optimization and skips regenerating the visual appearance of form fields.",
    features: ["Clears selected document information fields", "Keeps existing form field appearances"],
    browserSupported: true,
    limitationNotice: "These profiles keep embedded images at their original resolution. File size can increase when a PDF is rewritten.",
  },
];

export interface CompressPdfOptions {
  level: CompressionLevel;
  outputFilename?: string;
  onProgress?: (percent: number, stepMessage: string) => void;
}

/**
 * Modular PDF Compression Engine
 * Executes client-side optimization using pdf-lib's object stream packing.
 */
export async function compressPdfFile(
  file: File,
  options: CompressPdfOptions
): Promise<ProcessingResult> {
  const { level, outputFilename, onProgress } = options;
  const originalSize = file.size;

  onProgress?.(10, "Reading document structure...");
  const arrayBuffer = await file.arrayBuffer();

  const { PDFDocument } = await import("pdf-lib");
  let pdfDoc: PdfDocument;
  try {
    pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: false, updateMetadata: false });
  } catch (err: unknown) {
    const errStr = (err instanceof Error ? err.message : String(err)).toLowerCase();
    if (errStr.includes("encrypt") || errStr.includes("password")) {
      throw new Error(`"${file.name}" is password-protected. Please unlock or decrypt it before compressing.`);
    }
    throw new Error(`"${file.name}" is corrupted or unreadable.`);
  }

  const pageCount = pdfDoc.getPageCount();
  if (pageCount === 0) {
    throw new Error("This PDF document contains no readable pages.");
  }

  onProgress?.(35, `Applying ${level} optimization...`);

  if (level === "balanced" || level === "maximum") {
    onProgress?.(50, "Purging redundant metadata and creation headers...");
    // Strip non-essential document info to save bytes
    try {
      pdfDoc.setTitle("");
      pdfDoc.setAuthor("");
      pdfDoc.setSubject("");
      pdfDoc.setKeywords([]);
      pdfDoc.setProducer("iUseDaily PDF Optimizer");
      pdfDoc.setCreator("iUseDaily");
    } catch {
      // Ignore non-fatal metadata update errors
    }
  }

  onProgress?.(75, "Compacting cross-reference tables and object streams...");

  let compressedBytes: Uint8Array;
  if (level === "basic") {
    compressedBytes = await pdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });
  } else if (level === "balanced") {
    compressedBytes = await pdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50,
    });
  } else {
    // maximum
    compressedBytes = await pdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false,
    });
  }

  onProgress?.(90, "Evaluating compression efficiency...");
  const compressedSize = compressedBytes.length;
  const savedBytes = originalSize - compressedSize;
  const isSmaller = savedBytes > 0;
  const reductionPercentage = parseFloat(
    (((originalSize - compressedSize) / originalSize) * 100).toFixed(1)
  );

  const blob = new Blob([compressedBytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
  const downloadUrl = URL.createObjectURL(blob);

  const requestedName = outputFilename?.trim().replace(/\.pdf$/i, "");
  const baseName = requestedName || `${file.name.replace(/\.pdf$/i, "") || "document"}-optimized`;
  const finalFileName = `${baseName}.pdf`;

  onProgress?.(100, "Done!");

  return {
    fileName: finalFileName,
    fileSize: blob.size,
    formattedSize: formatBytes(blob.size),
    originalSize,
    savedBytes,
    reductionPercentage,
    isSmaller,
    downloadUrl,
    itemCount: 1,
    pageCount,
    meta: {
      level,
      originalSize,
      compressedSize,
      savedBytes,
      reductionPercentage,
      isSmaller,
    },
  };
}
