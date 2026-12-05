import type { PDFFont, PDFPage } from "pdf-lib";
import { readImageHeader } from "../image/raster-input";

export const pointsPerMm = 72 / 25.4;
export const paperSizes = { A4: [210, 297], A5: [148, 210], "US Letter": [215.9, 279.4] } as const;
export const hexRgb = (hex: string) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255) as [number, number, number];

export function wrapLines(text: string, width: number, measure: (text: string) => number) {
  return text.split(/\r?\n/).flatMap((paragraph) => {
    const lines: string[] = [];
    let line = "";
    for (const token of paragraph.split(/\s+/u)) {
      const next = (line ? line + " " : "") + token;
      if (line && measure(next) > width) { lines.push(line); line = ""; }
      if (measure(token) <= width) { line = line ? line + " " + token : token; continue; }
      const segments = typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(token)].map(({ segment }) => segment) : Array.from(token);
      for (const segment of segments) {
        if (line && measure(line + segment) > width) { lines.push(line); line = ""; }
        line += segment;
      }
    }
    return [...lines, line];
  });
}

export type PdfText = {
  measure: (value: string, size: number) => number;
  draw: (page: PDFPage, value: string, opts: { x: number; y: number; size: number; color?: import("pdf-lib").RGB }) => void;
};

export function fontText(primary: PDFFont, fallback?: PDFFont): PdfText {
  const supported = new Set(primary.getCharacterSet());
  const extra = new Set(fallback?.getCharacterSet());
  function runs(text: string) {
    const result: { value: string; font: PDFFont }[] = [];
    for (const char of text.replace(/\u00A0|\u202F/g, " ").replace(/[\p{Cc}]/gu, "")) {
      const code = char.codePointAt(0)!;
      const alternate = !supported.has(code) && fallback && extra.has(code);
      const font = alternate ? fallback : primary;
      const value = alternate || supported.has(code) ? char : "?";
      const last = result.at(-1);
      if (last?.font === font) last.value += value;
      else result.push({ value, font });
    }
    return result;
  }
  return {
    measure: (value, size) => runs(value).reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.value, size), 0),
    draw: (page, value, opts) => {
      let x = opts.x;
      for (const run of runs(value)) {
        page.drawText(run.value, { ...opts, x, font: run.font });
        x += run.font.widthOfTextAtSize(run.value, opts.size);
      }
    },
  };
}

type FontSource = (family: "NotoSans" | "NotoSansDevanagari") => Promise<ArrayBuffer | Uint8Array>;
const fonts = new Map<string, Promise<ArrayBuffer>>();
function browserFont(name: string) {
  const current = fonts.get(name);
  if (current) return current;
  const request = fetch(`/business-fonts/${name}-Regular.ttf`).then((response) => {
    if (!response.ok) throw new Error("The PDF font could not be loaded. Try again.");
    return response.arrayBuffer();
  }).catch((error) => { fonts.delete(name); throw error; });
  fonts.set(name, request);
  return request;
}

export async function businessPdf(text = "", fontSource: FontSource = browserFont) {
  const [{ PDFDocument, rgb }, kit, primary, secondary] = await Promise.all([
    import("pdf-lib"),
    // fontkit's Indic (Devanagari) shaper calls a global regeneratorRuntime that bundlers do not provide.
    import("regenerator-runtime/runtime.js").then(() => import("@pdf-lib/fontkit")),
    fontSource("NotoSans"),
    /[\u0900-\u097f]/.test(text) ? fontSource("NotoSansDevanagari") : undefined,
  ]);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(kit.default);
  const main = await pdf.embedFont(primary, { subset: true });
  const fallback = secondary ? await pdf.embedFont(secondary, { subset: true }) : undefined;
  return { pdf, text: fontText(main, fallback), rgb };
}

export function pdfBlob(bytes: Uint8Array) { return new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }); }
export function rasterBytes(data: string) {
  const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (char) => char.charCodeAt(0));
  const { width, height, format } = readImageHeader(bytes.buffer);
  if (width > 560 || height > 280 || (format !== "png" && format !== "jpeg") || !data.startsWith(`data:image/${format};base64,`)) {
    throw new Error("The saved image does not match supported branding dimensions or format.");
  }
  return bytes;
}
