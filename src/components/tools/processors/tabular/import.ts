import { parseDelimited, tableLimits, type Delimiter, type TableSheet } from "./delimited";

export type TableSource = { name: string; bytes: ArrayBuffer; delimiter?: Delimiter };

export async function readTables({ name, bytes, delimiter }: TableSource): Promise<TableSheet[]> {
  if (!bytes.byteLength || bytes.byteLength > tableLimits.bytes) throw new Error("Choose a non-empty file up to 5 MiB.");
  const view = new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength));
  const zipped = view[0] === 0x50 && view[1] === 0x4b;
  if (name.toLowerCase().endsWith(".xlsx")) {
    if (!zipped) throw new Error("The file does not contain a valid XLSX workbook.");
    return (await import("./xlsx")).readXlsx(bytes);
  }
  if (zipped || view[0] === 0xd0 && view[1] === 0xcf || !/\.(csv|tsv|txt)$/i.test(name)) {
    throw new Error("Choose an XLSX, CSV or TSV file. Legacy XLS and macro-enabled files are unsupported.");
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("The text file is not valid UTF-8.");
  }
  return [parseDelimited(text, delimiter ?? (name.toLowerCase().endsWith(".tsv") ? "\t" : undefined))];
}
