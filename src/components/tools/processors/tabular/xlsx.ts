import { tableLimits, type TableSheet } from "./delimited";

const decoder = new TextDecoder("utf-8", { fatal: true });
const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc;
});

function checksum(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}

async function inflate(bytes: Uint8Array<ArrayBuffer>, size: number, method: number) {
  if (method === 0) {
    if (bytes.length !== size) throw new Error("The workbook archive has inconsistent sizes.");
    return bytes;
  }
  if (typeof DecompressionStream !== "function") throw new Error("XLSX requires browser ZIP decompression. Use CSV or TSV in this browser.");
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const result = new Uint8Array(size);
  let offset = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (offset + chunk.value.length > size) throw new Error("The workbook expands beyond its declared size.");
      result.set(chunk.value, offset);
      offset += chunk.value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (offset !== size) throw new Error("The workbook archive is incomplete.");
  return result;
}

async function checkedWorkbook(bytes: ArrayBuffer) {
  const view = new DataView(bytes);
  const u16 = (offset: number) => view.getUint16(offset, true);
  const u32 = (offset: number) => view.getUint32(offset, true);
  const invalid = () => new Error("This is not a readable, standard XLSX workbook.");
  if (bytes.byteLength < 22 || u32(0) !== 0x04034b50) throw invalid();
  let end = bytes.byteLength - 22;
  while (end >= Math.max(0, bytes.byteLength - 65_557) && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.byteLength)) end--;
  if (end < 0 || u32(end) !== 0x06054b50 || u16(end + 4) || u16(end + 6) || u16(end + 8) !== u16(end + 10)) throw invalid();
  const entries = u16(end + 10);
  const directory = u32(end + 16);
  if (entries > tableLimits.zipEntries || directory + u32(end + 12) !== end) throw invalid();
  const { default: JSZip } = await import("jszip");
  const checked = new JSZip();
  const seen = new Set<string>();
  let total = 0;
  let at = directory;

  for (let index = 0; index < entries; index++) {
    if (at + 46 > end || u32(at) !== 0x02014b50) throw invalid();
    const flags = u16(at + 8), method = u16(at + 10), crc = u32(at + 16);
    const compressed = u32(at + 20), expanded = u32(at + 24);
    const nameLength = u16(at + 28), offset = u32(at + 42);
    const next = at + 46 + nameLength + u16(at + 30) + u16(at + 32);
    if (next > end || offset + 30 > directory || u32(offset) !== 0x04034b50 || flags & 1 || (method !== 0 && method !== 8)) throw invalid();
    const name = decoder.decode(new Uint8Array(bytes, at + 46, nameLength));
    if (!/^[\w./[\] -]+$/.test(name) || name.startsWith("/") || name.split("/").includes("..") || seen.has(name.toLowerCase())) throw invalid();
    seen.add(name.toLowerCase());
    if (/vbaproject|macrosheets|activex/i.test(name)) throw new Error("Macro-enabled workbooks are not supported.");
    const payload = offset + 30 + u16(offset + 26) + u16(offset + 28);
    if (payload + compressed > directory) throw invalid();
    total += expanded;
    if (total > tableLimits.inflatedBytes) throw new Error("The expanded workbook exceeds 24 MiB.");
    const decoded = await inflate(new Uint8Array(bytes, payload, compressed), expanded, method);
    if (checksum(decoded) !== crc) throw invalid();
    if (name === "[Content_Types].xml") {
      const content = decoder.decode(decoded);
      if (!content.includes("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml") || /<Override\b[^>]*macroenabled/i.test(content)) throw invalid();
    }
    // External relationship files are unnecessary for extracting worksheet values.
    if (!/(^xl\/externalLinks\/|^xl\/connections\.xml$)/i.test(name) && !name.endsWith("/")) {
      if (/(?:\.xml|\.rels)$/i.test(name) && /<!DOCTYPE|<!ENTITY/i.test(decoder.decode(decoded))) throw invalid();
      checked.file(name, decoded);
    }
    at = next;
  }
  if (at !== end || !checked.file("xl/workbook.xml") || !checked.file("[Content_Types].xml")) throw invalid();
  return checked.generateAsync({ type: "uint8array", compression: "STORE" });
}

export async function readXlsx(bytes: ArrayBuffer): Promise<TableSheet[]> {
  const safe = await checkedWorkbook(bytes);
  const xlsx = await import("xlsx");
  const book = xlsx.read(safe, { type: "array", dense: true, cellFormula: false, cellHTML: false, sheetRows: tableLimits.rows + 2 });
  if (!book.SheetNames.length || book.SheetNames.length > tableLimits.sheets) throw new Error("Use a workbook with up to 16 worksheets.");
  let cells = 0;
  return book.SheetNames.map((name) => {
    const sheet = book.Sheets[name];
    const address = sheet?.["!fullref"] ?? sheet?.["!ref"];
    if (!address) return { name, rows: [] };
    const range = xlsx.utils.decode_range(address);
    const rows = range.e.r + 1, columns = range.e.c + 1;
    cells += rows * columns;
    if (rows > tableLimits.rows + 1 || columns > tableLimits.columns || cells > tableLimits.cells) {
      throw new Error("The workbook exceeds the row, column or total cell budget.");
    }
    const matrix = xlsx.utils.sheet_to_json<string[]>(sheet, { header: 1, range: { s: { r: 0, c: 0 }, e: range.e }, raw: false, defval: "", blankrows: true });
    if (matrix.some((row) => row.some((value) => value.length > tableLimits.cellCharacters))) throw new Error("A cell exceeds the text length limit.");
    return { name, rows: matrix };
  });
}

export async function writeXlsx(rows: readonly (readonly string[])[]) {
  const xlsx = await import("xlsx");
  const sheet = xlsx.utils.aoa_to_sheet(rows.map((row) => row.map((value) => ({ t: "s", v: value }))));
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, sheet, "Cleaned data");
  const bytes: ArrayBuffer = xlsx.write(workbook, { bookType: "xlsx", type: "array", compression: true });
  return new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
