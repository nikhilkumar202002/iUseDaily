import { type Label, type SheetConfig, planSheet } from "./barcode";
import { businessPdf, hexRgb, pointsPerMm, rasterBytes } from "./pdf";

const xml = (value: string) => value.replace(/[^\u0009\u000a\u000d\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
})[char]!);
const num = (n: number) => String(Number(n.toFixed(6)));
const anchor = { Left: "start", Center: "middle", Right: "end" };
const canvasAnchor = { Left: "left", Center: "center", Right: "right" } as const;

export function labelSvg(label: Label) {
  const { width, height, foreground, background, shapes, text, art } = label;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${num(width)}mm" height="${num(height)}mm" viewBox="0 0 ${num(width)} ${num(height)}">
  <rect width="100%" height="100%" fill="${background}"/>
  <g fill="${foreground}">
    ${shapes.map((shape) => `<rect x="${num(shape.x)}" y="${num(shape.y)}" width="${num(shape.width)}" height="${num(shape.height)}"/>`).join("")}
    ${text.map((line) => `<text x="${num(line.x)}" y="${num(line.y)}" font-family="Arial, sans-serif" font-size="${num(line.size)}" font-weight="${line.bold ? "700" : "400"}" text-anchor="${anchor[line.align]}">${xml(line.text)}</text>`).join("")}
  </g>
  ${art ? `<image href="${art.data}" x="${num(art.x)}" y="${num(art.y)}" width="${num(art.width)}" height="${num(art.height)}"/>` : ""}
</svg>`;
}

export const rasterDpi = [150, 203, 300, 600] as const;
export function rasterDimensions(label: Pick<Label, "width" | "height">, dpi: number) {
  const scale = dpi / 25.4;
  return { width: Math.round(label.width * scale), height: Math.round(label.height * scale), scale };
}

function putPngDensity(blob: Blob, dpi: number) {
  return blob.arrayBuffer().then((raw) => {
    const bytes = new Uint8Array(raw), dv = new DataView(raw);
    const chunk = new Uint8Array(21);
    const data = new DataView(chunk.buffer);
    data.setUint32(0, 9);
    chunk.set([112, 72, 89, 115], 4);
    const density = Math.round(dpi / .0254);
    data.setUint32(8, density); data.setUint32(12, density); chunk[16] = 1;
    let crc = -1;
    for (const byte of chunk.slice(4, 17)) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    data.setUint32(17, (crc ^ -1) >>> 0);
    const parts: Uint8Array<ArrayBuffer>[] = [bytes.subarray(0, 33), chunk];
    let start = 33;
    while (start + 12 <= bytes.length) {
      const end = start + dv.getUint32(start) + 12;
      if (dv.getUint32(start + 4) !== 0x70485973) parts.push(bytes.subarray(start, end));
      start = end;
    }
    return new Blob(parts, { type: "image/png" });
  });
}

export async function labelPng(label: Label, dpi: number) {
  const { width, height, scale } = rasterDimensions(label, dpi);
  if (width * height > 25_000_000) throw new Error("The PNG exceeds 25 megapixels. Lower the DPI or use a vector export.");
  if (label.module * scale < 2) throw new Error("The selected DPI gives fewer than two pixels per module. Increase DPI or use SVG or PDF.");
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("The browser could not open a canvas.");
    ctx.fillStyle = label.background; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = label.foreground;
    for (const shape of label.shapes) {
      const x = Math.round(shape.x * scale), y = Math.round(shape.y * scale);
      ctx.fillRect(x, y, Math.round((shape.x + shape.width) * scale) - x, Math.round((shape.y + shape.height) * scale) - y);
    }
    for (const line of label.text) {
      ctx.textAlign = canvasAnchor[line.align];
      ctx.font = `${line.bold ? "700" : "400"} ${line.size * scale}px Arial, sans-serif`;
      ctx.fillText(line.text, line.x * scale, line.y * scale, (label.width - 4) * scale);
    }
    if (label.art) {
      const art = label.art;
      const image = new Image();
      image.src = art.data;
      await image.decode();
      const factor = Math.min(art.width / image.naturalWidth, art.height / image.naturalHeight);
      const w = image.naturalWidth * factor, h = image.naturalHeight * factor;
      ctx.drawImage(image, (art.x + (art.width - w) / 2) * scale, (art.y + (art.height - h) / 2) * scale, w * scale, h * scale);
    }
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("PNG creation failed.")), "image/png"));
    return await putPngDensity(blob, dpi);
  } finally { canvas.width = canvas.height = 0; }
}

export async function labelsPdf(labels: Label[], options: SheetConfig, fontSource?: Parameters<typeof businessPdf>[1]) {
  if (!labels.length) throw new Error("Generate at least one label first.");
  const total = labels.reduce((sum, label) => sum + label.copies, 0);
  const plan = planSheet(labels[0], options, total);
  if (labels.reduce((sum, label) => sum + label.copies * label.shapes.length, 0) > 500_000) throw new Error("This PDF would contain too many shapes. Export smaller batches.");
  const { pdf, text, rgb } = await businessPdf(labels.flatMap((label) => label.text.map((line) => line.text)).join(" "), fontSource);
  pdf.setTitle("iUseDaily labels");
  const asPt = (value: number) => value * pointsPerMm;
  let index = 0;
  let page = pdf.addPage([asPt(plan.width), asPt(plan.height)]);
  const images = new Map<string, Awaited<ReturnType<typeof pdf.embedPng>>>();
  for (const label of labels) {
    const dark = rgb(...hexRgb(label.foreground));
    const light = rgb(...hexRgb(label.background));
    const art = label.art;
    let logo = art && images.get(art.data);
    if (art && !logo) {
      logo = await (art.data.startsWith("data:image/png") ? pdf.embedPng(rasterBytes(art.data)) : pdf.embedJpg(rasterBytes(art.data)));
      images.set(art.data, logo);
    }
    for (let copy = 0; copy < label.copies; copy++) {
      const location = plan.place(index++);
      if (location.page >= pdf.getPageCount()) page = pdf.addPage([asPt(plan.width), asPt(plan.height)]);
      const { x, y } = location;
      function paint(rect: { x: number; y: number; width: number; height: number }, color = dark) {
        page.drawRectangle({ x: asPt(x + rect.x), y: asPt(plan.height - y - rect.y - rect.height), width: asPt(rect.width), height: asPt(rect.height), color });
      }
      paint({ x: 0, y: 0, width: label.width, height: label.height }, light);
      label.shapes.forEach((shape) => paint(shape));
      for (const line of label.text) {
        const size = asPt(line.size);
        const length = text.measure(line.text, size);
        const shift = line.align === "Right" ? length : line.align === "Center" ? length / 2 : 0;
        const settings = { x: asPt(x + line.x) - shift, y: asPt(plan.height - y - line.y), size, color: dark };
        text.draw(page, line.text, settings);
        if (line.bold) text.draw(page, line.text, { ...settings, x: settings.x + .15 });
      }
      if (logo && art) {
        const dims = logo.scaleToFit(asPt(art.width), asPt(art.height));
        page.drawImage(logo, { ...dims, x: asPt(x + art.x + art.width / 2) - dims.width / 2,
          y: asPt(plan.height - y - art.y - art.height / 2) - dims.height / 2 });
      }
    }
  }
  return { bytes: await pdf.save(), pages: plan.pages };
}

export type LabelOutcome = { row: number; name: string; sku: string; label?: Label; error?: string };

export async function labelsZip(
  rows: LabelOutcome[], extension: "svg" | "png", dpi: number, name: (value: string, extension: string) => string,
  onProgress: (progress: number, total: number) => void, signal: AbortSignal,
) {
  const { default: JSZip } = await import("jszip");
  const archive = new JSZip();
  const used = new Set<string>();
  const ready = rows.filter((row) => row.label);
  let totalBytes = 0;
  const failures: { row: number; error: string }[] = [];
  for (const [index, result] of ready.entries()) {
    signal.throwIfAborted();
    const label = result.label!;
    let blob: Blob;
    try {
      blob = extension === "png" ? await labelPng(label, dpi) : new Blob([labelSvg(label)], { type: "image/svg+xml" });
    } catch (error) { failures.push({ row: result.row, error: (error as Error).message }); continue; }
    const suggested = result.sku || result.name || `label-${result.row}`;
    let filename = name(suggested, extension);
    let suffix = 2;
    while (used.has(filename.toLowerCase())) {
      const stem = Array.from(filename.slice(0, -(extension.length + 1))).slice(0, 42).join("").replace(/-\d+$/, "");
      filename = name(`${stem}-${suffix++}`, extension);
    }
    totalBytes += blob.size;
    if (totalBytes > 64 * 1024 ** 2) throw new Error("This archive would exceed 64 MiB. Export smaller batches.");
    used.add(filename.toLowerCase());
    archive.file(filename, await blob.arrayBuffer());
    onProgress(index + 1, ready.length);
  }
  if (!used.size) throw new Error(failures[0]?.error ?? "No labels were available for this archive.");
  signal.throwIfAborted();
  const blob = await archive.generateAsync({ type: "blob", compression: "STORE" }, () => signal.throwIfAborted());
  return { blob, exported: used.size, failures };
}

