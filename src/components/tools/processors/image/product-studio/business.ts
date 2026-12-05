import { formatExtension, type StudioConfig } from "./settings";

export type CatalogueFields = { sku?: string; productName?: string; outputFilename?: string };

function stem(value: string) {
  const sanitized = value.normalize("NFC").replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "-").trim().replace(/[. ]+$/g, "");
  return sanitized.replace(/(?:\s*\.(?:png|jpe?g|webp))+$/i, "").replace(/^[. ]+|[. ]+$/g, "");
}

export function safeImageName(value: string, extension: string) {
  const base = stem(Array.from(stem(value)).slice(0, 54).join("")) || "image";
  const prefix = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(base) ? "_" : "";
  return `${prefix}${base}.${extension}`;
}

export function reserveImageName(value: string, extension: string, used: Set<string>) {
  let candidate = safeImageName(value, extension);
  const basename = candidate.slice(0, -(extension.length + 1));
  for (let suffix = 2; used.has(candidate.toLowerCase()); suffix++) {
    candidate = `${basename}-${suffix}.${extension}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

export function plannedName(source: string, index: number, config: StudioConfig, fields: CatalogueFields, used: Set<string>) {
  const original = stem(source) || "image";
  const sequence = String(index + 1).padStart(3, "0");
  const text = config.nameText.trim();
  const candidate = {
    original,
    prefix: text ? `${text}-${original}` : original,
    suffix: text ? `${original}-${text}` : original,
    sequence: text ? `${text}-${sequence}` : sequence,
    product: `${fields.productName || text || "product"}-${sequence}`,
    sku: fields.sku || text || original,
  }[config.naming];
  return reserveImageName(fields.outputFilename?.trim() || candidate, formatExtension(config.format), used);
}

function parseCsv(text: string) {
  const input = text.replace(/^\ufeff/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuote = false;
  let closed = false;
  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (inQuote) {
      if (char === '"' && input[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') {
        closed = true;
        inQuote = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      if (cell || closed) throw new Error("Unexpected quote in the CSV mapping.");
      inQuote = true;
    } else if (char === "," || char === "\r" || char === "\n") {
      row.push(cell);
      cell = "";
      closed = false;
      if (char !== ",") {
        if (row.some((value) => value.trim())) rows.push(row);
        row = [];
        if (char === "\r" && input[index + 1] === "\n") index++;
      }
    } else if (closed) {
      if (char !== " " && char !== "\t") throw new Error("Unexpected text after a quoted CSV field.");
    } else {
      cell += char;
    }
  }
  if (inQuote) throw new Error("An unclosed quote was found in the CSV mapping.");
  if (cell || row.length || closed) rows.push([...row, cell]);
  return rows;
}

export function catalogueKey(name: string) {
  return name.normalize("NFC").trim().toLowerCase();
}

export function readCatalogueCsv(text: string) {
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error("The CSV mapping is empty.");
  const fields = header.map((name) => name.trim().toLowerCase());
  const original = fields.indexOf("original_filename");
  if (original < 0) throw new Error("The CSV needs an original_filename column.");
  const sku = fields.indexOf("sku");
  const product = fields.indexOf("product_name");
  const output = fields.indexOf("output_filename");
  if (sku < 0 && product < 0 && output < 0) throw new Error("Add a sku, product_name, or output_filename column.");
  if (rows.length > 1000) throw new Error("Use a CSV with up to 1,000 mapping rows.");
  const mapped = new Map<string, CatalogueFields>();
  for (const row of rows) {
    if (row.length !== header.length) throw new Error("Each CSV row must have the same number of columns as the header.");
    const key = catalogueKey(row[original]);
    if (!key) continue;
    if (mapped.has(key)) throw new Error(`The CSV contains duplicate rows for “${row[original]}”.`);
    mapped.set(key, {
      sku: row[sku]?.trim().slice(0, 180), productName: row[product]?.trim().slice(0, 180),
      outputFilename: row[output]?.trim().slice(0, 180),
    });
  }
  if (!mapped.size) throw new Error("Add at least one filename mapping to the CSV.");
  return mapped;
}

export function makeStudioCsv(rows: readonly (readonly (string | number)[])[]) {
  return rows.map((row) => row.map((value) => {
    const text = String(value);
    const safe = typeof value === "string" && /^[\s\p{Cf}]*[=+\-@]|^[\t\r\n]/u.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n") + "\r\n";
}
