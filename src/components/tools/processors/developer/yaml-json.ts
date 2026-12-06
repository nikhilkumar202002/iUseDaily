/**
 * Safe YAML ⇄ JSON conversion with the `yaml` library (YAML 1.2 core schema).
 * Custom tags are rejected, aliases are limited and values JSON cannot
 * represent are reported instead of silently changed.
 */

import { fromJs, jsonLimits, stringifyJson, toJs, type JsonNode } from "./json";

export const yamlLimits = { characters: 2 * 1024 * 1024, aliases: 100 };

export type YamlIssue = { message: string; line?: number; column?: number };

function inspect(value: unknown, path: string, issues: string[], depth = 0): unknown {
  if (depth > jsonLimits.depth) throw new Error(`Nesting is deeper than ${jsonLimits.depth} levels.`);
  if (typeof value === "number" && !Number.isFinite(value)) {
    issues.push(`${path}: ${value} has no JSON equivalent and was converted to null.`);
    return null;
  }
  if (value instanceof Uint8Array) {
    issues.push(`${path}: binary data was converted to a Base64 string.`);
    let binary = "";
    value.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  if (value instanceof Date) return value;
  if (value instanceof Map) {
    const result: Record<string, unknown> = {};
    for (const [key, item] of value) {
      if (key !== null && typeof key === "object") issues.push(`${path}: a complex (non-string) key was converted to text.`);
      Object.defineProperty(result, String(key), { value: inspect(item, `${path}.${String(key)}`, issues, depth + 1), enumerable: true, writable: true, configurable: true });
    }
    return result;
  }
  if (value instanceof Set) {
    issues.push(`${path}: a YAML set was converted to an array.`);
    return [...value].map((item, i) => inspect(item, `${path}[${i}]`, issues, depth + 1));
  }
  if (Array.isArray(value)) return value.map((item, i) => inspect(item, `${path}[${i}]`, issues, depth + 1));
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value)) {
      Object.defineProperty(result, key, { value: inspect((value as Record<string, unknown>)[key], `${path}.${key}`, issues, depth + 1), enumerable: true, writable: true, configurable: true });
    }
    return result;
  }
  return value;
}

export async function yamlToJson(text: string, indent: number) {
  if (text.length > yamlLimits.characters) throw new Error("YAML input is limited to 2 MB.");
  const YAML = await import("yaml");
  const docs = YAML.parseAllDocuments(text, { schema: "core", uniqueKeys: true, prettyErrors: true, strict: true, customTags: [], intAsBigInt: true });
  const list = Array.isArray(docs) ? docs : [docs];
  const issues: string[] = [];
  const warnings: YamlIssue[] = [];
  const values: unknown[] = [];
  for (const doc of list) {
    if (doc.errors.length) {
      const error = doc.errors[0];
      const [line, column] = error.linePos?.[0] ? [error.linePos[0].line, error.linePos[0].col] : [undefined, undefined];
      return { error: { message: error.message.split("\n")[0], line, column } as YamlIssue };
    }
    const unresolved = doc.warnings.find((warning) => /Unresolved tag/i.test(warning.message));
    if (unresolved) {
      return { error: { message: `Custom tags are not allowed: ${unresolved.message.split("\n")[0].replace(/^Unresolved tag: /, "")}`, line: unresolved.linePos?.[0]?.line, column: unresolved.linePos?.[0]?.col } as YamlIssue };
    }
    for (const warning of doc.warnings) warnings.push({ message: warning.message.split("\n")[0], line: warning.linePos?.[0]?.line, column: warning.linePos?.[0]?.col });
    values.push(inspect(doc.toJS({ maxAliasCount: yamlLimits.aliases, mapAsMap: true }), "$", issues));
  }
  const value = values.length === 1 ? values[0] : values;
  const node = fromJs(value);
  return { json: stringifyJson(node, { indent }) + "\n", documents: values.length, issues, warnings };
}

export async function jsonToYaml(root: JsonNode, indent: number) {
  const YAML = await import("yaml");
  // BigInt keeps integers beyond 2^53 exact in the YAML output.
  const value = toJs(root, { bigint: true });
  // The YAML 1.1 schema quotes strings such as yes, on, n and 0777 that YAML 1.1
  // parsers (PyYAML, older tooling) would otherwise read as booleans or numbers.
  // The quoted output reads the same in YAML 1.2.
  return YAML.stringify(value, { indent, lineWidth: 0, aliasDuplicateObjects: false, schema: "yaml-1.1" });
}
