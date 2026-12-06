/**
 * JSON ⇄ CSV conversion. Reuses the Data Cleaner's CSV parser and encoder,
 * which handle quoting, BOMs and spreadsheet formula-injection protection.
 */

import { delimiters, parseDelimited, spreadsheetSafeText, tableHeaders, type Delimiter } from "../tabular/delimited";
import { stringifyJson, type JsonNode } from "./json";

export { delimiters };
export type { Delimiter };

export type JsonToCsvOptions = {
  delimiter: Delimiter;
  /** "json" keeps arrays as JSON text in one cell; "columns" expands them to indexed columns. */
  arrays: "json" | "columns";
  flatten: boolean;
  header: boolean;
};

/** A number keeps its exact JSON digits and is never formula-protected. */
type Cell = string | { number: string };

export function jsonToCsv(root: JsonNode, options: JsonToCsvOptions) {
  const records = root.type === "array" ? root.items : [root];
  if (!records.length) throw new Error("The JSON array is empty.");
  if (records.length > 10_000) throw new Error("CSV export is limited to 10,000 records.");
  const columns: string[] = [];
  const seen = new Set<string>();
  const rows: Map<string, Cell>[] = [];
  let nestedKept = 0;

  function cell(node: JsonNode): Cell {
    switch (node.type) {
      case "string": return node.value;
      // Numbers stay numbers (exact digits) so they are not treated as formulas.
      case "number": return { number: node.raw };
      case "boolean": return String(node.value);
      case "null": return "";
      default: nestedKept++; return stringifyJson(node, { indent: 0 });
    }
  }

  function add(row: Map<string, Cell>, column: string, value: Cell) {
    if (!seen.has(column)) {
      if (seen.size >= 500) throw new Error("More than 500 columns. Turn off flattening or array expansion.");
      seen.add(column);
      columns.push(column);
    }
    row.set(column, value);
  }

  function walk(row: Map<string, Cell>, node: JsonNode, prefix: string, depth: number) {
    if (depth > 32) throw new Error("Nesting is too deep to flatten.");
    if (options.flatten && node.type === "object" && node.members.length) {
      for (const { key, value } of node.members) walk(row, value, prefix ? `${prefix}.${key}` : key, depth + 1);
    } else if (options.flatten && options.arrays === "columns" && node.type === "array" && node.items.length) {
      node.items.forEach((item, index) => walk(row, item, `${prefix}[${index}]`, depth + 1));
    } else add(row, prefix || "value", cell(node));
  }

  for (const record of records) {
    const row = new Map<string, Cell>();
    if (record.type === "object") for (const { key, value } of record.members) walk(row, value, key, 1);
    else walk(row, record, "value", 1);
    rows.push(row);
  }
  const table: Cell[][] = rows.map((row) => columns.map((column) => row.get(column) ?? ""));
  if (options.header) table.unshift(columns);
  const text = (value: Cell) => (typeof value === "string" ? value : value.number);
  const csv = table.map((row) => row.map((value) => {
    // Text that a spreadsheet could run as a formula is prefixed with an apostrophe.
    const content = typeof value === "string" ? spreadsheetSafeText(value) : value.number;
    return /["\r\n]|^\s|\s$/.test(content) || content.includes(options.delimiter) ? `"${content.replaceAll('"', '""')}"` : content;
  }).join(options.delimiter)).join("\r\n") + "\r\n";
  return { csv, columns, rows: rows.length, nestedKept, preview: table.slice(0, 51).map((row) => row.map(text)) };
}

export type CsvToJsonOptions = {
  delimiter?: Delimiter;
  header: boolean;
  /** Convert numeric, boolean and empty values. Leading-zero numbers always stay text. */
  inferTypes: boolean;
  emptyAsNull: boolean;
  /** Rebuild nested objects from dotted column names. */
  unflatten: boolean;
};

function typed(value: string, options: CsvToJsonOptions): unknown {
  if (value === "") return options.emptyAsNull ? null : "";
  if (!options.inferTypes) return value;
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null") return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(value)) {
    const number = Number(value);
    // Keep the text when converting would lose precision.
    if (Number.isFinite(number) && (String(number) === value || /[.eE]/.test(value) && !/^-?\d{16,}/.test(value))) return number;
  }
  return value;
}

function setPath(target: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split(".");
  let current = target;
  for (const [index, part] of parts.entries()) {
    if (index === parts.length - 1) {
      Object.defineProperty(current, part, { value, enumerable: true, writable: true, configurable: true });
      return;
    }
    const existing = Object.prototype.hasOwnProperty.call(current, part) ? current[part] : undefined;
    if (existing === undefined || existing === null || typeof existing !== "object") {
      const next: Record<string, unknown> = {};
      Object.defineProperty(current, part, { value: next, enumerable: true, writable: true, configurable: true });
      current = next;
    } else current = existing as Record<string, unknown>;
  }
}

export function csvToJson(text: string, options: CsvToJsonOptions) {
  const table = parseDelimited(text, options.delimiter);
  const width = Math.max(...table.rows.map((row) => row.length));
  const headers = options.header ? tableHeaders(table.rows[0] ?? [], width) : Array.from({ length: width }, (_, i) => `column${i + 1}`);
  const body = options.header ? table.rows.slice(1) : table.rows;
  const conflicts = options.unflatten && headers.some((header) => headers.some((other) => other !== header && other.startsWith(header + ".")));
  const records = body.map((row) => {
    const record: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      const value = typed(row[index] ?? "", options);
      if (options.unflatten && !conflicts && header.includes(".") && !/^\.|\.$|\.\./.test(header)) setPath(record, header, value);
      else Object.defineProperty(record, header, { value, enumerable: true, writable: true, configurable: true });
    });
    return record;
  });
  return { records, delimiter: table.delimiter ?? ",", uneven: table.uneven ?? 0, headers, unflattenConflict: conflicts };
}
