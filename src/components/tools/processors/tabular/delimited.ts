export const tableLimits = {
  bytes: 5 * 1024 * 1024,
  inflatedBytes: 24 * 1024 * 1024,
  zipEntries: 180,
  sheets: 16,
  rows: 10_000,
  columns: 80,
  cells: 240_000,
  cellCharacters: 16_384,
};

export const delimiters = { comma: ",", tab: "\t", semicolon: ";", pipe: "|" } as const;
export type Delimiter = typeof delimiters[keyof typeof delimiters];
export type TableSheet = { name: string; rows: string[][]; uneven?: number; delimiter?: Delimiter };

export function detectDelimiter(source: string): Delimiter {
  const candidates = Object.values(delimiters);
  const totals = candidates.map(() => 0);
  const samples: number[][] = [];
  let quoted = false;
  for (let i = 0; i < Math.min(source.length, 128 * 1024) && samples.length < 12; i++) {
    const char = source[i];
    if (char === '"') {
      if (quoted && source[i + 1] === '"') i++;
      else quoted = !quoted;
    }
    if (quoted) continue;
    const delimiter = candidates.findIndex((candidate) => candidate === char);
    if (delimiter >= 0) totals[delimiter]++;
    if (char === "\n" || char === "\r") {
      samples.push([...totals]);
      totals.fill(0);
      if (char === "\r" && source[i + 1] === "\n") i++;
    }
  }
  if (totals.some(Boolean)) samples.push(totals);
  let best: Delimiter = ",";
  let score = 0;
  for (const [i, delimiter] of candidates.entries()) {
    const counts = samples.map((sample) => sample[i]).filter(Boolean);
    const frequencies = new Map<number, number>();
    for (const value of counts) frequencies.set(value, (frequencies.get(value) ?? 0) + 1);
    for (const [value, count] of frequencies) {
      const next = count * 10 + Math.min(value, 9) - (samples.length - counts.length) * 3;
      if (next > score) {
        score = next;
        best = delimiter;
      }
    }
  }
  return best;
}

export function parseDelimited(input: string, delimiter = detectDelimiter(input)): TableSheet {
  const source = input.replace(/^\uFEFF/, "");
  if (!source.trim()) throw new Error("No tabular data was found.");
  if (source.length > tableLimits.bytes || /[\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(source)) {
    throw new Error("Choose a UTF-8 CSV or TSV file with usable text.");
  }

  const rows: string[][] = [];
  let record: string[] = [];
  let value = "";
  let quoted = false;
  let closed = false;
  let cells = 0;
  let trailing = false;
  function finishCell() {
    if (value.length > tableLimits.cellCharacters || record.length >= tableLimits.columns || ++cells > tableLimits.cells) {
      throw new Error("This table exceeds the cell or column limit.");
    }
    record.push(value);
    value = "";
    closed = false;
  }
  function finishRecord() {
    finishCell();
    if (rows.length > tableLimits.rows) throw new Error("This table exceeds the row limit.");
    rows.push(record);
    record = [];
  }
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    trailing = false;
    if (quoted) {
      if (char !== '"') value += char;
      else if (source[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (char === delimiter) {
      finishCell();
    } else if (char === "\r" || char === "\n") {
      finishRecord();
      trailing = true;
      if (char === "\r" && source[i + 1] === "\n") i++;
    } else if (char === '"' && !closed && value === "") {
      quoted = true;
    } else if (closed || char === '"') {
      if (!closed || char !== " ") throw new Error(`Unexpected quotation at record ${rows.length + 1}.`);
    } else {
      value += char;
    }
    if (value.length > tableLimits.cellCharacters) throw new Error("A cell exceeds the text length limit.");
  }
  if (quoted) throw new Error(`An opening quote was not closed at record ${rows.length + 1}.`);
  if (!trailing) finishRecord();
  const width = Math.max(...rows.map((row) => row.length));
  if (width * rows.length > tableLimits.cells) throw new Error("This table exceeds the rectangular cell budget.");
  const uneven = rows.filter((row) => row.length !== width).length;
  return { name: "Imported table", rows, uneven, delimiter };
}

export function spreadsheetSafeText(value: string) {
  return /^[\s\p{Cf}]*[=+\-@]|^[\t\r\n]/u.test(value) ? "'" + value : value;
}

export function encodeDelimited(rows: readonly (readonly (string | number)[])[], delimiter: Delimiter = ",") {
  return "\uFEFF" + rows.map((row) => row.map((cell) => {
    const value = typeof cell === "number" ? String(cell) : spreadsheetSafeText(cell);
    return '"' + value.replaceAll('"', '""') + '"';
  }).join(delimiter)).join("\r\n") + "\r\n";
}

export function tableHeaders(row: string[], width: number) {
  const names = new Set<string>();
  return Array.from({ length: width }, (_, index) => {
    const base = row[index]?.trim() || `Column ${index + 1}`;
    let name = base;
    for (let suffix = 2; names.has(name.toLowerCase()); suffix++) name = `${base} (${suffix})`;
    names.add(name.toLowerCase());
    return name;
  });
}
