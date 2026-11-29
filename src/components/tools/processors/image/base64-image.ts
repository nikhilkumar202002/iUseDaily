/**
 * base64-image.ts
 *
 * Browser-native Base64 / Data URL conversion utilities for the iUseDaily
 * Image to Base64 tool.
 *
 * Rules:
 *  - No server calls; all processing is local in the browser.
 *  - No re-encoding of pixels; the original file bytes are preserved.
 *  - Chunk-safe Base64 encoding — avoids call-stack overflow on large files.
 *  - SVG content is validated before acceptance; markup is never injected.
 */

import { formatBytes } from "../other/other-utils";

// ---------------------------------------------------------------------------
// Public interfaces
// ---------------------------------------------------------------------------

export type SupportedMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/gif"
  | "image/svg+xml";

export interface Base64Result {
  /** File id (matches ToolFile.id) */
  id: string;
  /** Original file reference */
  file: File;
  /** Display name */
  name: string;
  /** Canonical MIME type (may be corrected from sniffing) */
  mimeType: string;
  /** Original file size in bytes */
  originalSize: number;
  /** Original file size, human-readable */
  originalFormattedSize: string;
  /** Dimensions, only available for raster images */
  dimensions?: { width: number; height: number };
  /** Object URL suitable for <img src> — caller must revoke */
  previewUrl: string;

  /** Pure Base64 string (no data: prefix) */
  base64: string;
  /** Complete Data URL — `data:<mime>;base64,<base64>` */
  dataUrl: string;
  /** Length of the base64 string in characters */
  base64Length: number;
  /** Approximate size of the encoded string in bytes */
  encodedSize: number;
  /** Encoded size, human-readable */
  encodedFormattedSize: string;

  /** HTML <img> snippet */
  htmlSnippet: string;
  /** CSS background-image snippet */
  cssSnippet: string;

  /** Whether the file is SVG */
  isSvg: boolean;
  /** SVG validation error, if any */
  svgError?: string;
}

export interface Base64BatchResult {
  items: Base64Result[];
  totalOriginalSize: number;
  totalEncodedSize: number;
}

export interface Base64ConvertOptions {
  onProgress?: (
    percent: number,
    currentIndex: number,
    total: number,
    message: string
  ) => void;
}

// ---------------------------------------------------------------------------
// MIME sniffing
// ---------------------------------------------------------------------------

/** Magic-byte signatures for the formats we accept */
const MAGIC: Array<{ mime: SupportedMime; bytes: number[]; offset?: number }> =
  [
    // JPEG: FF D8 FF
    { mime: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    { mime: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
    // GIF87a / GIF89a
    { mime: "image/gif", bytes: [0x47, 0x49, 0x46, 0x38] },
    // WebP: RIFF????WEBP
    { mime: "image/webp", bytes: [0x52, 0x49, 0x46, 0x46] },
  ];

/**
 * Sniff up to the first 12 bytes of a file to identify its format.
 * Returns the detected MIME type or null for unrecognised binary formats.
 */
async function sniffMime(file: File): Promise<SupportedMime | null> {
  const headerBytes = await file.slice(0, 12).arrayBuffer();
  const view = new Uint8Array(headerBytes);

  for (const sig of MAGIC) {
    const match = sig.bytes.every((b, i) => view[i + (sig.offset ?? 0)] === b);
    if (!match) continue;

    // Extra check for WebP: bytes 8-11 must be "WEBP" (0x57455250)
    if (sig.mime === "image/webp") {
      if (
        view[8] === 0x57 &&
        view[9] === 0x45 &&
        view[10] === 0x50 &&
        view[11] === 0x50
      ) {
        return "image/webp";
      }
      continue;
    }

    return sig.mime;
  }

  return null;
}

/**
 * Validate SVG content:
 *  - Must parse as valid XML.
 *  - Root element must be <svg>.
 *  - Must not contain <script> elements.
 *
 * Returns null on success, or an error message string.
 */
async function validateSvg(file: File): Promise<string | null> {
  try {
    const text = await file.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, "image/svg+xml");

    // DOMParser signals parse errors via a <parsererror> element
    const parseError = doc.querySelector("parseerror, parsererror");
    if (parseError) {
      return "SVG file is not valid XML.";
    }

    const root = doc.documentElement;
    if (root.tagName.toLowerCase() !== "svg") {
      return "File does not appear to be a valid SVG document.";
    }

    const scripts = doc.querySelectorAll("script");
    if (scripts.length > 0) {
      return "SVG file contains embedded <script> elements. For security reasons this file is not accepted.";
    }

    return null;
  } catch {
    return "Could not read SVG file content.";
  }
}

// ---------------------------------------------------------------------------
// Raster dimension reader
// ---------------------------------------------------------------------------

function readImageDimensions(
  blobUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = blobUrl;
  });
}

// ---------------------------------------------------------------------------
// Chunk-safe Base64 encoding
// ---------------------------------------------------------------------------

/**
 * Convert an ArrayBuffer to a Base64 string using a chunked approach that
 * avoids the `Maximum call stack size exceeded` error that occurs when
 * calling `String.fromCharCode(...new Uint8Array(largeBuffer))`.
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const CHUNK = 8192; // 8 KiB per chunk
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, i + CHUNK);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

// ---------------------------------------------------------------------------
// HTML / CSS snippet generators
// ---------------------------------------------------------------------------

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildHtmlSnippet(dataUrl: string, name: string): string {
  const alt = escapeAttr(name.replace(/\.[^/.]+$/, ""));
  return `<img src="${dataUrl}" alt="${alt}" />`;
}

function buildCssSnippet(dataUrl: string): string {
  return `.element {\n  background-image: url("${dataUrl}");\n  background-size: contain;\n  background-repeat: no-repeat;\n}`;
}

// ---------------------------------------------------------------------------
// Core conversion — single file
// ---------------------------------------------------------------------------

export interface SingleFileConvertResult {
  result?: Base64Result;
  error?: string;
}

export async function convertImageToBase64(
  id: string,
  file: File
): Promise<SingleFileConvertResult> {
  // ── 1. Determine MIME ────────────────────────────────────────────────────
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const isSvg =
    ext === "svg" ||
    file.type === "image/svg+xml" ||
    file.type === "text/html"; // some browsers misidentify svg

  let mimeType: SupportedMime;

  if (isSvg) {
    // Validate SVG content before accepting
    const svgErr = await validateSvg(file);
    if (svgErr) {
      return { error: svgErr };
    }
    mimeType = "image/svg+xml";
  } else {
    // Try magic bytes first; fall back to file.type; reject unknowns
    const sniffed = await sniffMime(file);
    const declared = file.type as SupportedMime;

    const knownMimes: SupportedMime[] = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (sniffed) {
      mimeType = sniffed;
    } else if (knownMimes.includes(declared)) {
      mimeType = declared;
    } else {
      return {
        error: `Unsupported format: "${file.type || ext}". Accepted formats are JPG, PNG, WebP, GIF and SVG.`,
      };
    }
  }

  // ── 2. Reject empty files ────────────────────────────────────────────────
  if (file.size === 0) {
    return { error: "The file is empty." };
  }

  // ── 3. Create preview Blob URL ───────────────────────────────────────────
  const previewUrl = URL.createObjectURL(file);

  // ── 4. Read dimensions for raster images ────────────────────────────────
  let dimensions: { width: number; height: number } | undefined;
  if (mimeType !== "image/svg+xml") {
    const dims = await readImageDimensions(previewUrl);
    if (dims.width > 0) {
      dimensions = dims;
    }
  }

  // ── 5. Encode to Base64 using chunk-safe approach ────────────────────────
  let base64: string;
  try {
    const buffer = await file.arrayBuffer();
    base64 = arrayBufferToBase64(buffer);
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    return {
      error: `Failed to read file: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const dataUrl = `data:${mimeType};base64,${base64}`;
  const base64Length = base64.length;
  // Base64 overhead: each 3 bytes → 4 chars; padding may add up to 2 chars
  const encodedSize = Math.ceil((base64Length * 3) / 4);

  // ── 6. Build snippets ────────────────────────────────────────────────────
  const htmlSnippet = buildHtmlSnippet(dataUrl, file.name);
  const cssSnippet = buildCssSnippet(dataUrl);

  return {
    result: {
      id,
      file,
      name: file.name,
      mimeType,
      originalSize: file.size,
      originalFormattedSize: formatBytes(file.size),
      dimensions,
      previewUrl,
      base64,
      dataUrl,
      base64Length,
      encodedSize,
      encodedFormattedSize: formatBytes(encodedSize),
      htmlSnippet,
      cssSnippet,
      isSvg: mimeType === "image/svg+xml",
    },
  };
}

// ---------------------------------------------------------------------------
// Batch conversion
// ---------------------------------------------------------------------------

export async function convertImageBatch(
  files: Array<{ id: string; file: File }>,
  options: Base64ConvertOptions = {}
): Promise<Base64BatchResult> {
  const items: Base64Result[] = [];
  let totalOriginalSize = 0;
  let totalEncodedSize = 0;

  for (let i = 0; i < files.length; i++) {
    const { id, file } = files[i];
    const percent = Math.round(((i + 1) / files.length) * 100);

    options.onProgress?.(
      percent,
      i + 1,
      files.length,
      `Converting ${file.name} (${i + 1} of ${files.length})…`
    );

    const { result, error } = await convertImageToBase64(id, file);
    if (result) {
      items.push(result);
      totalOriginalSize += result.originalSize;
      totalEncodedSize += result.encodedSize;
    } else {
      // Push an error placeholder so the UI can show per-file errors
      // We store an empty base64 and surface the error via a flag
      const previewUrl = URL.createObjectURL(file);
      items.push({
        id,
        file,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        originalSize: file.size,
        originalFormattedSize: formatBytes(file.size),
        previewUrl,
        base64: "",
        dataUrl: "",
        base64Length: 0,
        encodedSize: 0,
        encodedFormattedSize: "—",
        htmlSnippet: "",
        cssSnippet: "",
        isSvg: false,
        svgError: error,
      });
      totalOriginalSize += file.size;
    }
  }

  return { items, totalOriginalSize, totalEncodedSize };
}
