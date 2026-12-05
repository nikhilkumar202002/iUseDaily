import { z } from "zod";
import { tableHeaders, tableLimits } from "./delimited";

export type DataRow = { id: number; cells: string[] };
export type Dataset = { headers: string[]; rows: DataRow[] };
export const columnTypes = ["Unknown", "Text", "Number", "Date", "Boolean", "Email", "Phone number"] as const;
export type ColumnType = typeof columnTypes[number];

export function makeDataset(rows: string[][], header: number): Dataset {
  const width = Math.max(0, ...rows.map((row) => row.length));
  return {
    headers: tableHeaders(header < 0 ? [] : rows[header] ?? [], width),
    rows: rows.slice(header + 1).map((cells, index) => ({
      id: index + header + 2, cells: Array.from({ length: width }, (_, column) => cells[column] ?? ""),
    })),
  };
}

const empty = (value: string) => value.trim() === "";
const email = (value: string) => /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(value.trim());
const decimal = (value: string) => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim());
const bool = (value: string) => /^(?:true|false|yes|no)$/i.test(value.trim());
const leadingZeros = (value: string) => /^0\d/.test(value.trim());

export const dateFormats = ["ISO YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"] as const;
export type DateFormat = typeof dateFormats[number];

export function isoDate(value: string, format: DateFormat) {
  const match = value.trim().match(format === dateFormats[0] ? /^(\d{4})-(\d{2})-(\d{2})$/ : /^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, a, b, c] = match;
  const [year, month, day] = format === dateFormats[0] ? [a, b, c] : format === dateFormats[1] ? [c, b, a] : [c, a, b];
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

export function phoneNumber(value: string, region: string) {
  const plain = value.trim();
  if (!/^\+?[\d().\s-]+$/.test(plain)) return null;
  const compact = plain.replace(/[().\s-]/g, "");
  if (compact.startsWith("+")) {
    if (region === "IN") return /^\+91[6-9]\d{9}$/.test(compact) ? compact : null;
    if (region === "US/CA") return /^\+1[2-9]\d{2}[2-9]\d{6}$/.test(compact) ? compact : null;
    return /^\+[1-9]\d{6,14}$/.test(compact) ? compact : null;
  }
  if (region === "IN" && /^[6-9]\d{9}$/.test(compact)) return "+91" + compact;
  if (region === "US/CA" && /^[2-9]\d{2}[2-9]\d{6}$/.test(compact)) return "+1" + compact;
  return null;
}

export function profile(data: Dataset) {
  const unique = new Set<string>();
  let blankRows = 0;
  const columns = data.headers.map((name) => ({ name, missing: 0, candidates: new Set<ColumnType>(columnTypes.filter((type) => type !== "Unknown")) }));
  for (const { cells } of data.rows) {
    unique.add(JSON.stringify(cells));
    if (cells.every(empty)) blankRows++;
    cells.forEach((value, i) => {
      const column = columns[i];
      if (empty(value)) {
        column.missing++;
        return;
      }
      // Leading zeros and "+country code" digit strings are identifiers, not quantities.
      if (!decimal(value) || leadingZeros(value) || /^\+\d{7,}$/.test(value.trim())) column.candidates.delete("Number");
      if (!isoDate(value, dateFormats[0])) column.candidates.delete("Date");
      if (!bool(value)) column.candidates.delete("Boolean");
      if (!email(value)) column.candidates.delete("Email");
      if (!phoneNumber(value, "International")) column.candidates.delete("Phone number");
    });
  }
  const summaries = columns.map(({ name, missing, candidates }) => ({
    name, missing, type: data.rows.length === missing ? "Unknown" : ([...candidates].find((type) => type !== "Text") ?? "Text"),
  }));
  return {
    rows: data.rows.length, columns: data.headers.length, duplicates: data.rows.length - unique.size,
    blankRows, emptyColumns: summaries.filter((column) => column.missing === data.rows.length).length,
    missing: summaries.reduce((total, column) => total + column.missing, 0), summaries,
  };
}

export const operations = {
  dedupe: "Remove duplicate rows", blank: "Remove blank rows", emptyColumns: "Remove empty columns",
  removeRows: "Delete selected rows", removeColumns: "Delete selected columns", trim: "Trim whitespace",
  spaces: "Collapse repeated spaces", breaks: "Remove line breaks", replace: "Find and replace",
  uppercase: "Uppercase", lowercase: "Lowercase", title: "Title case", normalize: "Normalize Unicode (NFC)",
  fill: "Replace missing values", rename: "Rename a column", move: "Move a column", split: "Split a column",
  combine: "Combine columns", convert: "Convert selected column types", date: "Normalize dates to ISO",
  decimal: "Normalize decimal text", prefix: "Add prefix", suffix: "Add suffix", sequence: "Generate sequential IDs",
} as const;
export type OperationKind = keyof typeof operations;
const kindSchema = z.enum(Object.keys(operations) as [OperationKind, ...OperationKind[]]);
export const operationSchema = z.object({
  kind: kindSchema, cols: z.array(z.number().int().min(0).max(tableLimits.columns - 1)).max(tableLimits.columns),
  ids: z.array(z.number().int().min(1).max(tableLimits.rows + 1)).max(tableLimits.rows),
  input: z.string().max(240), output: z.string().max(240),
});
export type Operation = z.infer<typeof operationSchema>;

function normalizeDecimal(value: string, separator = ".") {
  if (separator === "," && value.includes(".")) return null;
  const standard = value.trim().replace(separator, ".");
  if (!decimal(standard)) return null;
  const negative = standard.startsWith("-");
  const [whole, fraction] = standard.replace(/^[+-]/, "").split(".");
  const digits = whole.replace(/^0+(?=\d)/, "") || "0";
  const decimals = fraction?.replace(/0+$/, "");
  return (negative && (digits !== "0" || decimals) ? "-" : "") + digits + (decimals ? "." + decimals : "");
}

function keyFor(cells: string[], columns: number[]) {
  return JSON.stringify(columns.map((column) => cells[column] ?? ""));
}
function distinctName(headers: string[], requested: string) {
  return tableHeaders([...headers, requested], headers.length + 1).at(-1)!;
}

export function applyOperation(data: Dataset, operation: Operation): { data: Dataset; changed: number; failed: number } {
  const { kind, input, output } = operation;
  const columns = [...new Set(operation.cols)].filter((index) => index < data.headers.length);
  const first = columns[0];
  const selected = new Set(columns);
  let changed = 0;
  let failed = 0;
  let headers = data.headers;
  let rows = data.rows;

  if (kind === "dedupe") {
    const seen = new Set<string>();
    const keepLast = input === "last";
    const ordered = keepLast ? [...rows].reverse() : rows;
    rows = ordered.filter(({ cells }) => {
      const key = columns.length ? keyFor(cells, columns) : JSON.stringify(cells);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (keepLast) rows.reverse();
    changed = data.rows.length - rows.length;
  } else if (kind === "blank" || kind === "removeRows") {
    const ids = new Set(operation.ids);
    rows = rows.filter((row) => kind === "blank" ? !row.cells.every(empty) : !ids.has(row.id));
    changed = data.rows.length - rows.length;
  } else if (kind === "emptyColumns" || kind === "removeColumns" || kind === "move") {
    let keep = headers.map((_, index) => index);
    if (kind === "move") {
      const destination = Number(input) - 1;
      if (columns.length !== 1 || !Number.isInteger(destination) || destination < 0 || destination >= headers.length) throw new Error("Select one column and enter its new position.");
      keep.splice(first, 1);
      keep.splice(destination, 0, first);
    } else {
      keep = keep.filter((index) => kind === "emptyColumns" ? rows.some(({ cells }) => !empty(cells[index])) : !selected.has(index));
    }
    if (!keep.length) throw new Error("Keep at least one column.");
    if (keep.length !== headers.length || keep.some((index, position) => index !== position)) {
      headers = keep.map((index) => headers[index]);
      rows = rows.map((row) => ({ ...row, cells: keep.map((index) => row.cells[index]) }));
      changed = rows.length;
    }
  } else if (kind === "rename" || kind === "split" || kind === "combine" || kind === "sequence") {
    if ((kind === "rename" || kind === "split") && columns.length !== 1) throw new Error("Select exactly one column.");
    if (kind === "rename") {
      if (!output.trim()) throw new Error("Enter a new column name.");
      headers = [...headers];
      headers[first] = distinctName(headers.filter((_, index) => index !== first), output.trim());
    } else if (kind === "split") {
      if (!input) throw new Error("Enter a split delimiter.");
      const parts = rows.map(({ cells }) => cells[first].split(input, tableLimits.columns + 1));
      const count = Math.max(1, ...parts.map((part) => part.length));
      if (count > 1 && count + headers.length - 1 > tableLimits.columns) throw new Error("Splitting would exceed 80 columns.");
      if (count > 1) {
        const names = headers.filter((_, index) => index !== first);
        const inserted = Array.from({ length: count }, (_, index) => {
          const name = distinctName(names, `${headers[first]} ${index + 1}`);
          names.push(name);
          return name;
        });
        headers = [...headers.slice(0, first), ...inserted, ...headers.slice(first + 1)];
        rows = rows.map((row, index) => ({
          ...row, cells: [...row.cells.slice(0, first), ...Array.from({ length: count }, (_, part) => parts[index][part] ?? ""), ...row.cells.slice(first + 1)],
        }));
        changed = rows.length;
      }
    } else {
      if (kind === "combine" && columns.length < 2) throw new Error("Select at least two columns to combine.");
      if (kind === "sequence" && (!/^\d{1,12}$/.test(input || "1"))) throw new Error("Enter a non-negative whole starting number of up to 12 digits.");
      headers = [...headers, distinctName(headers, output.trim() || (kind === "combine" ? "Combined" : "ID"))];
      rows = rows.map((row, index) => ({
        ...row, cells: [...row.cells, kind === "combine" ? columns.map((col) => row.cells[col]).join(input) : String(Number(input || "1") + index)],
      }));
      changed = rows.length;
    }
  } else {
    if (!columns.length) throw new Error("Select at least one column.");
    if (kind === "replace" && !input) throw new Error("Enter text to find.");
    const transforms: Partial<Record<OperationKind, (value: string) => string | null>> = {
      trim: (value) => value.trim(), spaces: (value) => value.replace(/[^\S\r\n]+/gu, " "),
      breaks: (value) => value.replace(/\r\n|[\r\n]/g, " "), replace: (value) => value.split(input).join(output),
      uppercase: (value) => value.toUpperCase(), lowercase: (value) => value.toLowerCase(),
      title: (value) => value.toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_, boundary: string, char: string) => boundary + char.toUpperCase()),
      normalize: (value) => value.normalize("NFC"), fill: (value) => empty(value) ? output : value,
      prefix: (value) => input + value, suffix: (value) => value + input,
      date: (value) => empty(value) ? value : isoDate(value, input as DateFormat),
      decimal: (value) => empty(value) ? value : normalizeDecimal(value, input === "," ? "," : "."),
      convert: (value) => {
        if (empty(value) || input === "Text") return value;
        if (input === "Number") return normalizeDecimal(value);
        if (input === "Date") return isoDate(value, dateFormats[0]);
        if (input === "Boolean") return bool(value) ? String(/true|yes/i.test(value.trim())) : null;
        if (input === "Email") return email(value) ? value.trim() : null;
        if (input === "Phone number") return phoneNumber(value, output);
        return null;
      },
    };
    const transform = transforms[kind]!;
    rows = rows.map((row) => {
      let edited = false;
      const cells = row.cells.map((value, index) => {
        if (!selected.has(index)) return value;
        const next = transform(value);
        if (next === null) { failed++; return value; }
        if (next !== value) edited = true;
        return next;
      });
      if (edited) changed++;
      return edited ? { ...row, cells } : row;
    });
  }

  if (headers.length > tableLimits.columns || rows.length * headers.length > tableLimits.cells) throw new Error("This operation exceeds the table size limit.");
  let characters = 0;
  for (const row of rows) for (const cell of row.cells) {
    characters += cell.length;
    if (cell.length > tableLimits.cellCharacters || characters > tableLimits.inflatedBytes) throw new Error("This operation exceeds the text budget.");
  }
  return { data: { headers, rows }, changed, failed };
}

export function runOperations(table: Dataset, queue: Operation[]) {
  let data = table;
  const steps: { changed: number; failed: number }[] = [];
  for (const operation of queue) {
    const result = applyOperation(data, operation);
    data = result.data;
    steps.push({ changed: result.changed, failed: result.failed });
  }
  // A single queued operation reports its own counts. Longer queues report per-step counts and their sums.
  return {
    data, steps,
    changed: steps.reduce((sum, step) => sum + step.changed, 0),
    failed: steps.reduce((sum, step) => sum + step.failed, 0),
  };
}

export const recipes = {
  "Customer contact cleanup": "Trims and collapses spaces, removes blank and exact duplicate rows, lowercases email columns, then checks email syntax and required names.",
  "Employee data validation": "Trims text and removes blank rows, then checks required and duplicate identifiers, email syntax and ISO dates.",
  "Product catalogue cleanup": "Trims text, removes line breaks and blank rows, removes duplicate SKUs keeping the first, then checks required SKUs and numeric prices.",
  "Sales report cleanup": "Trims text, removes blank rows, exact duplicates and empty columns, then checks numeric amounts and ISO dates.",
  "Email list formatting": "Trims and lowercases email columns, removes blank rows and duplicate addresses, then checks email syntax.",
} as const;
export type RecipeName = keyof typeof recipes;
export type RecipeRule = Omit<Rule, "col"> & { header: string };

/**
 * Builds a recipe from the current headers and inferred column types. Rules refer to
 * header names so they can be resolved after operations that remove columns.
 */
export function buildRecipe(name: RecipeName, data: Dataset): { operations: Operation[]; rules: RecipeRule[] } {
  const { summaries } = profile(data);
  const all = data.headers.map((_, index) => index);
  const pick = (test: (header: string, type: ColumnType) => boolean) => all.filter((index) => test(data.headers[index], summaries[index].type as ColumnType));
  const emails = pick((header, type) => type === "Email" || /e-?mail/i.test(header));
  const ids = pick((header) => /(^|[\s_-])(id|sku|code|emp(loyee)?\s*(no|number|id))([\s_-]|$)|^(sku|id)$/i.test(header));
  const skus = pick((header) => /sku|item\s*code|product\s*code/i.test(header));
  const amounts = pick((header, type) => type !== "Phone number" && (type === "Number" || /price|mrp|cost|amount|total|revenue|qty|quantity/i.test(header)));
  const dates = pick((header, type) => type === "Date");
  const names = pick((header) => /name/i.test(header));
  const op = (kind: OperationKind, cols: number[] = [], input = "", output = ""): Operation => ({ kind, cols, input, output, ids: [] });
  const rule = (cols: number[], kind: Rule["kind"], input = "", output = "") => cols.map((col) => ({ header: data.headers[col], kind, input, output }));
  const text = op("trim", all);
  const operations: Operation[] = [];
  const rules: RecipeRule[] = [];
  if (name === "Customer contact cleanup") {
    operations.push(text, op("spaces", all), op("blank"), ...(emails.length ? [op("lowercase", emails)] : []), op("dedupe"));
    rules.push(...rule(emails, "Email syntax"), ...rule(names.slice(0, 2), "Required"));
  } else if (name === "Employee data validation") {
    operations.push(text, op("spaces", all), op("blank"));
    rules.push(...rule(ids.slice(0, 2), "Required"), ...rule(ids.slice(0, 2), "Duplicate identifiers"), ...rule(emails, "Email syntax"), ...rule(dates, "Date format", dateFormats[0]));
  } else if (name === "Product catalogue cleanup") {
    operations.push(text, op("breaks", all), op("spaces", all), op("blank"), skus.length ? op("dedupe", [skus[0]], "first") : op("dedupe"));
    rules.push(...rule(skus.slice(0, 1), "Required"), ...rule(skus.slice(0, 1), "Duplicate identifiers"), ...rule(amounts.filter((col) => /price|mrp|cost/i.test(data.headers[col])), "Number"));
  } else if (name === "Sales report cleanup") {
    operations.push(text, op("blank"), op("dedupe"), op("emptyColumns"));
    rules.push(...rule(amounts, "Number"), ...rule(dates, "Date format", dateFormats[0]));
  } else {
    if (!emails.length) throw new Error("No email column was detected. Rename the column to include “email” or use individual operations.");
    operations.push(op("trim", emails), op("lowercase", emails), op("blank"), op("dedupe", [emails[0]], "first"));
    rules.push(...rule(emails, "Email syntax"), ...rule(emails.slice(0, 1), "Required"));
  }
  return { operations, rules: rules.slice(0, 12) };
}

export function resolveRecipeRules(rules: RecipeRule[], headers: string[]): Rule[] {
  return rules.flatMap(({ header, ...rest }) => {
    const col = headers.indexOf(header);
    return col < 0 ? [] : [{ ...rest, col }];
  });
}

export const rules = ["Required", "Email syntax", "Phone format", "Number", "Number range", "Date format", "Allowed values", "Text length", "Duplicate identifiers", "Custom expression"] as const;
export const ruleSchema = z.object({ col: z.number().int().min(0).max(tableLimits.columns - 1), kind: z.enum(rules), input: z.string().max(120), output: z.string().max(120) });
export type Rule = z.infer<typeof ruleSchema>;

export function validationFailures(data: Dataset, rule: Rule, matches?: boolean[]) {
  const occurrences = new Map<string, number>();
  if (rule.kind === "Duplicate identifiers") for (const { cells } of data.rows) {
    const value = cells[rule.col] ?? "";
    if (!empty(value)) occurrences.set(value, (occurrences.get(value) ?? 0) + 1);
  }
  const allowed = new Set(rule.input.split("|").map((value) => value.trim()));
  if (rule.kind === "Date format" && !dateFormats.includes(rule.input as DateFormat)) throw new Error("Select the expected date format.");
  if (rule.kind === "Allowed values" && !rule.input.trim()) throw new Error("Enter allowed values separated by |.");
  if (rule.kind === "Phone format" && !["International", "IN", "US/CA"].includes(rule.input)) throw new Error("Select a phone format region.");
  if (rule.kind === "Number range" || rule.kind === "Text length") {
    const valid = rule.kind === "Text length" ? (value: string) => /^\d+$/.test(value.trim()) : decimal;
    if (!valid(rule.input) || !valid(rule.output) || !Number.isFinite(Number(rule.input)) || !Number.isFinite(Number(rule.output)) || Number(rule.input) > Number(rule.output)) {
      throw new Error("Enter a valid minimum and maximum in ascending order.");
    }
  }
  const within = (value: number) => value >= Number(rule.input) && value <= Number(rule.output);
  return data.rows.flatMap((row, index) => {
    const value = row.cells[rule.col] ?? "";
    if (rule.kind !== "Required" && empty(value)) return [];
    const valid = {
      Required: !empty(value), "Email syntax": email(value),
      "Phone format": Boolean(phoneNumber(value, rule.input)), Number: decimal(value),
      "Number range": decimal(value) && within(Number(value)),
      "Date format": Boolean(isoDate(value, rule.input as DateFormat)),
      "Allowed values": allowed.has(value.trim()), "Text length": within(Array.from(value).length),
      "Duplicate identifiers": (occurrences.get(value) ?? 0) < 2,
      "Custom expression": Boolean(matches?.[index]),
    }[rule.kind];
    return valid ? [] : [{ id: row.id, column: rule.col, rule: rule.kind }];
  });
}

export function compareDatasets(a: Dataset, b: Dataset, aKeys: number[], bKeys: number[]) {
  if (!aKeys.length || aKeys.length !== bKeys.length) throw new Error("Choose the same number of key columns on each side.");
  function group(data: Dataset, cols: number[]) {
    const result = new Map<string, DataRow[]>();
    for (const row of data.rows) {
      const key = keyFor(row.cells, cols);
      const group = result.get(key);
      if (group) group.push(row);
      else result.set(key, [row]);
    }
    return result;
  }
  const ag = group(a, aKeys), bg = group(b, bKeys);
  const bColumns = new Map(b.headers.map((name, i) => [name, i]));
  return [...new Set([...ag.keys(), ...bg.keys()])].map((key) => {
    const left = ag.get(key) ?? [], right = bg.get(key) ?? [];
    const missingKey = (JSON.parse(key) as string[]).some(empty);
    const changes = left.length === 1 && right.length === 1 && !missingKey ? a.headers.flatMap((column, i) => {
      const j = bColumns.get(column);
      if (j === undefined || aKeys.includes(i) || bKeys.includes(j) || left[0].cells[i] === right[0].cells[j]) return [];
      return [{ column, before: left[0].cells[i], after: right[0].cells[j] }];
    }) : [];
    const status = missingKey ? "Blank key" : left.length > 1 || right.length > 1 ? "Duplicate key"
      : !left.length ? "Missing from A" : !right.length ? "Missing from B" : changes.length ? "Changed" : "Matching";
    return { key, status, aRows: left.map(({ id }) => id).join(", "), bRows: right.map(({ id }) => id).join(", "), changes };
  });
}
