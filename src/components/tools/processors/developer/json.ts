/**
 * Lossless JSON engine shared by the developer tools.
 *
 * - Parses into an AST that keeps the original number text, so large
 *   integers and long decimals are never rounded by JavaScript numbers.
 * - Keeps every object member in source order, including duplicate keys,
 *   and reports duplicates so callers can warn about data loss.
 * - Never creates objects keyed by user input (no prototype pollution).
 * - Enforces size and nesting limits and reports line/column on errors.
 */

export const jsonLimits = {
  characters: 5 * 1024 * 1024,
  depth: 256,
  nodes: 1_000_000,
};

export type JsonMember = { key: string; value: JsonNode };
export type JsonNode =
  | { type: "object"; members: JsonMember[] }
  | { type: "array"; items: JsonNode[] }
  | { type: "string"; value: string }
  | { type: "number"; raw: string }
  | { type: "boolean"; value: boolean }
  | { type: "null" };

export type JsonValueType = JsonNode["type"];

export type DuplicateKey = { path: string; key: string; count: number };

export type JsonParseResult = {
  root: JsonNode;
  duplicates: DuplicateKey[];
  /** Number literals that cannot be represented exactly as a JavaScript number. */
  imprecise: string[];
  nodes: number;
  depth: number;
};

export class JsonSyntaxError extends Error {
  readonly line: number;
  readonly column: number;
  readonly offset: number;
  constructor(message: string, line: number, column: number, offset: number) {
    super(`${message} (line ${line}, column ${column})`);
    this.name = "JsonSyntaxError";
    this.line = line;
    this.column = column;
    this.offset = offset;
  }
}

const identifier = /^[A-Za-z_$][\w$]*$/;

/** JSONPath-style path segment for display. */
export function pathSegment(parent: string, key: string | number) {
  if (typeof key === "number") return `${parent}[${key}]`;
  return identifier.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`;
}

function describe(char: string | undefined) {
  if (char === undefined) return "end of input";
  if (char === "\n") return "a line break";
  return `“${char}”`;
}

/** True when the literal survives a round trip through a JavaScript number. */
export function isExactNumber(raw: string) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return false;
  if (/^-?\d+$/.test(raw)) return Number.isSafeInteger(value) || BigInt(raw) === BigInt(value);
  return canonicalNumber(raw) === canonicalNumber(String(value));
}

/**
 * Canonical decimal form used to compare numbers by value without precision
 * loss: "1.50", "15e-1" and "1.5" all become "15e-1".
 */
export function canonicalNumber(raw: string) {
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(raw);
  if (!match) return raw;
  const [, sign, int, frac = "", exp = "0"] = match;
  let digits = (int + frac).replace(/^0+/, "");
  if (!digits) return "0";
  let exponent = Number(exp) - frac.length;
  const trailing = digits.length - digits.replace(/0+$/, "").length;
  digits = digits.slice(0, digits.length - trailing);
  exponent += trailing;
  return `${sign}${digits}e${exponent}`;
}

export function parseJson(text: string, limits = jsonLimits): JsonParseResult {
  if (text.length > limits.characters) {
    throw new Error(`Input is larger than ${Math.round(limits.characters / 1024 / 1024)} MB. Split it into smaller documents.`);
  }
  let pos = 0;
  let nodes = 0;
  let maxDepth = 0;
  const duplicates: DuplicateKey[] = [];
  const imprecise: string[] = [];

  function fail(message: string, at = pos): never {
    let line = 1;
    let lineStart = 0;
    for (let i = 0; i < at && i < text.length; i++) {
      if (text.charCodeAt(i) === 10) {
        line++;
        lineStart = i + 1;
      }
    }
    throw new JsonSyntaxError(message, line, at - lineStart + 1, at);
  }

  function skip() {
    for (;;) {
      const c = text.charCodeAt(pos);
      if (c === 32 || c === 9 || c === 10 || c === 13) pos++;
      else if (c === 0xfeff && pos === 0) pos++;
      else if (c === 47 && (text[pos + 1] === "/" || text[pos + 1] === "*")) fail("Comments are not allowed in JSON");
      else return;
    }
  }

  function parseString(): string {
    const start = pos;
    pos++; // opening quote
    let out = "";
    let chunk = pos;
    for (;;) {
      if (pos >= text.length) fail("Unterminated string", start);
      const c = text.charCodeAt(pos);
      if (c === 34) {
        out += text.slice(chunk, pos);
        pos++;
        return out;
      }
      if (c < 0x20) fail("Control characters must be escaped inside strings");
      if (c === 92) {
        out += text.slice(chunk, pos);
        const e = text[pos + 1];
        const simple: Record<string, string> = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
        if (e !== undefined && e in simple) {
          out += simple[e];
          pos += 2;
        } else if (e === "u") {
          const hex = text.slice(pos + 2, pos + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("Invalid Unicode escape", pos);
          out += String.fromCharCode(parseInt(hex, 16));
          pos += 6;
        } else fail(`Invalid escape sequence \\${e ?? ""}`, pos);
        chunk = pos;
        continue;
      }
      pos++;
    }
  }

  function parseNumber(): JsonNode {
    const match = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
    match.lastIndex = pos;
    const found = match.exec(text);
    if (!found || found[0] === "-") fail(`Unexpected ${describe(text[pos])}`);
    const raw = found[0];
    const next = text[pos + raw.length];
    if (next !== undefined && /[\w.+-]/.test(next)) fail(`Invalid number ${JSON.stringify(raw + next)}`, pos);
    pos += raw.length;
    if (!isExactNumber(raw) && imprecise.length < 50) imprecise.push(raw);
    return { type: "number", raw };
  }

  function parseValue(depth: number, path: string): JsonNode {
    if (++nodes > limits.nodes) fail(`More than ${limits.nodes.toLocaleString("en-US")} values`);
    if (depth > maxDepth) maxDepth = depth;
    if (depth > limits.depth) fail(`Nesting is deeper than ${limits.depth} levels`);
    skip();
    const c = text[pos];
    if (c === "{") {
      pos++;
      const members: JsonMember[] = [];
      const seen = new Map<string, number>();
      skip();
      if (text[pos] === "}") {
        pos++;
        return { type: "object", members };
      }
      for (;;) {
        skip();
        if (text[pos] !== '"') fail(text[pos] === "}" ? "Trailing comma before }" : `Expected a property name in double quotes, found ${describe(text[pos])}`);
        const key = parseString();
        skip();
        if (text[pos] !== ":") fail(`Expected “:” after property name, found ${describe(text[pos])}`);
        pos++;
        const value = parseValue(depth + 1, pathSegment(path, key));
        members.push({ key, value });
        seen.set(key, (seen.get(key) ?? 0) + 1);
        skip();
        if (text[pos] === ",") {
          pos++;
          continue;
        }
        if (text[pos] === "}") {
          pos++;
          break;
        }
        fail(`Expected “,” or “}”, found ${describe(text[pos])}`);
      }
      for (const [key, count] of seen) if (count > 1 && duplicates.length < 200) duplicates.push({ path, key, count });
      return { type: "object", members };
    }
    if (c === "[") {
      pos++;
      const items: JsonNode[] = [];
      skip();
      if (text[pos] === "]") {
        pos++;
        return { type: "array", items };
      }
      for (;;) {
        skip();
        if (text[pos] === "]") fail("Trailing comma before ]");
        items.push(parseValue(depth + 1, pathSegment(path, items.length)));
        skip();
        if (text[pos] === ",") {
          pos++;
          continue;
        }
        if (text[pos] === "]") {
          pos++;
          break;
        }
        fail(`Expected “,” or “]”, found ${describe(text[pos])}`);
      }
      return { type: "array", items };
    }
    if (c === '"') return { type: "string", value: parseString() };
    if (c === "-" || (c !== undefined && c >= "0" && c <= "9")) return parseNumber();
    for (const [word, node] of [["true", { type: "boolean", value: true }], ["false", { type: "boolean", value: false }], ["null", { type: "null" }]] as const) {
      if (text.startsWith(word, pos)) {
        pos += word.length;
        return node;
      }
    }
    if (c === "'") fail("Strings must use double quotes");
    if (c === undefined) fail(pos === 0 || !text.trim() ? "The input is empty" : "Unexpected end of input");
    fail(`Unexpected ${describe(c)}`);
  }

  const root = parseValue(0, "$");
  skip();
  if (pos < text.length) fail(`Unexpected ${describe(text[pos])} after the JSON value`);
  return { root, duplicates, imprecise, nodes, depth: maxDepth };
}

export type StringifyOptions = {
  /** Spaces per level, "\t" for tabs, or 0 for minified output. */
  indent?: number | "\t";
  sortKeys?: boolean;
};

function sortedMembers(members: JsonMember[]) {
  return [...members].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** Serialises an AST, keeping number literals exactly as written. */
export function stringifyJson(node: JsonNode, options: StringifyOptions = {}): string {
  const unit = options.indent === "\t" ? "\t" : " ".repeat(options.indent ?? 2);
  const pretty = unit.length > 0;
  const parts: string[] = [];
  function write(value: JsonNode, depth: number) {
    switch (value.type) {
      case "string": parts.push(JSON.stringify(value.value)); return;
      case "number": parts.push(value.raw); return;
      case "boolean": parts.push(String(value.value)); return;
      case "null": parts.push("null"); return;
      case "array": {
        if (!value.items.length) { parts.push("[]"); return; }
        const inner = pretty ? "\n" + unit.repeat(depth + 1) : "";
        parts.push("[");
        value.items.forEach((item, i) => {
          if (i) parts.push(",");
          parts.push(inner);
          write(item, depth + 1);
        });
        parts.push(pretty ? "\n" + unit.repeat(depth) + "]" : "]");
        return;
      }
      case "object": {
        if (!value.members.length) { parts.push("{}"); return; }
        const inner = pretty ? "\n" + unit.repeat(depth + 1) : "";
        const members = options.sortKeys ? sortedMembers(value.members) : value.members;
        parts.push("{");
        members.forEach((member, i) => {
          if (i) parts.push(",");
          parts.push(inner, JSON.stringify(member.key), pretty ? ": " : ":");
          write(member.value, depth + 1);
        });
        parts.push(pretty ? "\n" + unit.repeat(depth) + "}" : "}");
      }
    }
  }
  write(node, 0);
  return parts.join("");
}

/** Last member wins, matching JSON.parse semantics for duplicate keys. */
export function objectEntries(node: Extract<JsonNode, { type: "object" }>) {
  const map = new Map<string, JsonNode>();
  for (const { key, value } of node.members) map.set(key, value);
  return map;
}

export type ToJsOptions = {
  /** Convert integers that are not exactly representable to BigInt. */
  bigint?: boolean;
};

/**
 * Converts an AST to plain JavaScript values. Object keys are defined as own
 * data properties, so "__proto__" and similar keys cannot pollute prototypes.
 */
export function toJs(node: JsonNode, options: ToJsOptions = {}): unknown {
  switch (node.type) {
    case "string": return node.value;
    case "boolean": return node.value;
    case "null": return null;
    case "number":
      if (options.bigint && /^-?\d+$/.test(node.raw) && !Number.isSafeInteger(Number(node.raw))) return BigInt(node.raw);
      return Number(node.raw);
    case "array": return node.items.map((item) => toJs(item, options));
    case "object": {
      const result: Record<string, unknown> = {};
      for (const { key, value } of node.members) {
        Object.defineProperty(result, key, { value: toJs(value, options), enumerable: true, writable: true, configurable: true });
      }
      return result;
    }
  }
}

/** Builds an AST from plain JavaScript values (used by YAML/CSV converters). */
export function fromJs(value: unknown, depth = 0): JsonNode {
  if (depth > jsonLimits.depth) throw new Error(`Nesting is deeper than ${jsonLimits.depth} levels.`);
  if (value === null || value === undefined) return { type: "null" };
  if (typeof value === "string") return { type: "string", value };
  if (typeof value === "boolean") return { type: "boolean", value };
  if (typeof value === "bigint") return { type: "number", raw: value.toString() };
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`${value} cannot be represented in JSON.`);
    return { type: "number", raw: Object.is(value, -0) ? "0" : String(value) };
  }
  if (Array.isArray(value)) return { type: "array", items: value.map((item) => fromJs(item, depth + 1)) };
  if (value instanceof Date) return { type: "string", value: value.toISOString() };
  if (value instanceof Map) {
    return { type: "object", members: [...value].map(([key, item]) => ({ key: String(key), value: fromJs(item, depth + 1) })) };
  }
  if (typeof value === "object") {
    return { type: "object", members: Object.keys(value).map((key) => ({ key, value: fromJs((value as Record<string, unknown>)[key], depth + 1) })) };
  }
  throw new Error(`A ${typeof value} value cannot be represented in JSON.`);
}

export function nodeTypeLabel(node: JsonNode) {
  if (node.type === "number") return /^-?\d+$/.test(node.raw) ? "integer" : "number";
  return node.type;
}

export function nodeSummary(node: JsonNode): string {
  switch (node.type) {
    case "object": return `{${node.members.length}}`;
    case "array": return `[${node.items.length}]`;
    case "string": return JSON.stringify(node.value.length > 120 ? node.value.slice(0, 117) + "…" : node.value);
    case "number": return node.raw;
    case "boolean": return String(node.value);
    case "null": return "null";
  }
}

export type JsonSearchHit = { path: string; key?: string; preview: string; match: "key" | "value" };

/** Finds keys or primitive values containing the query (case-insensitive). */
export function searchJson(root: JsonNode, query: string, limit = 500): JsonSearchHit[] {
  const needle = query.toLowerCase();
  const hits: JsonSearchHit[] = [];
  if (!needle) return hits;
  const stack: [JsonNode, string, string | undefined][] = [[root, "$", undefined]];
  while (stack.length && hits.length < limit) {
    const [node, path, key] = stack.pop()!;
    if (key !== undefined && key.toLowerCase().includes(needle)) hits.push({ path, key, preview: nodeSummary(node), match: "key" });
    else if (node.type !== "object" && node.type !== "array" && nodeSummary(node).toLowerCase().includes(needle)) {
      hits.push({ path, key, preview: nodeSummary(node), match: "value" });
    }
    if (node.type === "object") for (let i = node.members.length - 1; i >= 0; i--) {
      const member = node.members[i];
      stack.push([member.value, pathSegment(path, member.key), member.key]);
    }
    if (node.type === "array") for (let i = node.items.length - 1; i >= 0; i--) stack.push([node.items[i], pathSegment(path, i), undefined]);
  }
  return hits;
}

export const sampleJson = `{
  "id": 9007199254740993,
  "name": "iUseDaily sample order",
  "createdAt": "2026-12-06T09:30:00Z",
  "paid": true,
  "total": 1499.50,
  "coupon": null,
  "customer": { "id": "c_1024", "email": "asha@example.com", "tags": ["vip", "beta"] },
  "items": [
    { "sku": "00123", "title": "USB-C cable", "qty": 2, "price": 249.75 },
    { "sku": "00456", "title": "Laptop stand", "qty": 1, "price": 1000 }
  ]
}`;
