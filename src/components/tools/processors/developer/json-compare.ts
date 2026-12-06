/**
 * Structural JSON comparison on the lossless AST.
 * Object key order is ignored structurally (reported separately), numbers are
 * compared by exact decimal value, and arrays can be matched by index, by
 * content (unordered) or by an identifying key.
 */

import { canonicalNumber, nodeSummary, nodeTypeLabel, objectEntries, pathSegment, stringifyJson, type JsonNode } from "./json";

export type ArrayMode = "index" | "unordered" | "key";

export type CompareOptions = {
  arrayMode: ArrayMode;
  /** Property used to match array objects when arrayMode is "key". */
  arrayKey?: string;
  /** Report objects whose key order differs. */
  reportKeyOrder?: boolean;
  maxDifferences?: number;
};

export type DifferenceKind = "added" | "removed" | "changed" | "type" | "order";

export type JsonDifference = {
  kind: DifferenceKind;
  path: string;
  before?: string;
  after?: string;
  beforeType?: string;
  afterType?: string;
};

export type CompareResult = {
  differences: JsonDifference[];
  summary: Record<DifferenceKind, number>;
  truncated: boolean;
  /** True when both documents have the same structure and values. */
  structurallyEqual: boolean;
  /** True when the canonical text (2-space indent, original key order) is identical. */
  textuallyEqual: boolean;
};

/** Canonical signature for unordered matching (keys sorted, numbers canonical). */
export function signature(node: JsonNode): string {
  switch (node.type) {
    case "number": return `n:${canonicalNumber(node.raw)}`;
    case "string": return `s:${JSON.stringify(node.value)}`;
    case "boolean": return `b:${node.value}`;
    case "null": return "null";
    case "array": return `[${node.items.map(signature).join(",")}]`;
    case "object": {
      const entries = [...objectEntries(node)].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      return `{${entries.map(([key, value]) => `${JSON.stringify(key)}:${signature(value)}`).join(",")}}`;
    }
  }
}

function preview(node: JsonNode) {
  return node.type === "object" || node.type === "array" ? stringifyJson(node, { indent: 0 }).slice(0, 200) : nodeSummary(node);
}

export function compareJson(left: JsonNode, right: JsonNode, options: CompareOptions): CompareResult {
  const max = options.maxDifferences ?? 5000;
  const differences: JsonDifference[] = [];
  let truncated = false;
  const summary: Record<DifferenceKind, number> = { added: 0, removed: 0, changed: 0, type: 0, order: 0 };

  function push(diff: JsonDifference) {
    summary[diff.kind]++;
    if (differences.length < max) differences.push(diff);
    else truncated = true;
  }

  function walk(a: JsonNode, b: JsonNode, path: string) {
    if (a.type !== b.type) {
      push({ kind: "type", path, before: preview(a), after: preview(b), beforeType: nodeTypeLabel(a), afterType: nodeTypeLabel(b) });
      return;
    }
    switch (a.type) {
      case "number":
        if (canonicalNumber(a.raw) !== canonicalNumber((b as typeof a).raw)) push({ kind: "changed", path, before: a.raw, after: (b as typeof a).raw });
        return;
      case "string":
      case "boolean":
        if (a.value !== (b as typeof a).value) push({ kind: "changed", path, before: nodeSummary(a), after: nodeSummary(b) });
        return;
      case "null":
        return;
      case "object": {
        const left = objectEntries(a);
        const right = objectEntries(b as typeof a);
        for (const [key, value] of left) {
          const other = right.get(key);
          const child = pathSegment(path, key);
          if (other === undefined) push({ kind: "removed", path: child, before: preview(value), beforeType: nodeTypeLabel(value) });
          else walk(value, other, child);
        }
        for (const [key, value] of right) {
          if (!left.has(key)) push({ kind: "added", path: pathSegment(path, key), after: preview(value), afterType: nodeTypeLabel(value) });
        }
        if (options.reportKeyOrder) {
          const shared = (keys: string[]) => keys.filter((key) => left.has(key) && right.has(key));
          if (shared([...left.keys()]).join("\0") !== shared([...right.keys()]).join("\0")) push({ kind: "order", path });
        }
        return;
      }
      case "array": {
        const other = b as typeof a;
        if (options.arrayMode === "unordered") {
          const remaining = new Map<string, number[]>();
          other.items.forEach((item, index) => {
            const key = signature(item);
            remaining.set(key, [...(remaining.get(key) ?? []), index]);
          });
          a.items.forEach((item, index) => {
            const list = remaining.get(signature(item));
            if (list?.length) list.shift();
            else push({ kind: "removed", path: pathSegment(path, index), before: preview(item), beforeType: nodeTypeLabel(item) });
          });
          for (const indexes of remaining.values()) for (const index of indexes) {
            push({ kind: "added", path: pathSegment(path, index), after: preview(other.items[index]), afterType: nodeTypeLabel(other.items[index]) });
          }
          return;
        }
        if (options.arrayMode === "key" && options.arrayKey) {
          const keyOf = (item: JsonNode) => {
            if (item.type !== "object") return undefined;
            const value = objectEntries(item).get(options.arrayKey!);
            return value && value.type !== "object" && value.type !== "array" ? signature(value) : undefined;
          };
          const keyed = a.items.every((item) => keyOf(item) !== undefined) && other.items.every((item) => keyOf(item) !== undefined);
          if (keyed) {
            const rightByKey = new Map<string, number>();
            other.items.forEach((item, index) => { if (!rightByKey.has(keyOf(item)!)) rightByKey.set(keyOf(item)!, index); });
            const matched = new Set<number>();
            a.items.forEach((item, index) => {
              const label = `${path}[${options.arrayKey}=${nodeSummary(objectEntries(item as Extract<JsonNode, { type: "object" }>).get(options.arrayKey!)!)}]`;
              const target = rightByKey.get(keyOf(item)!);
              if (target === undefined || matched.has(target)) push({ kind: "removed", path: label, before: preview(item), beforeType: nodeTypeLabel(item) });
              else {
                matched.add(target);
                walk(item, other.items[target], label);
              }
              void index;
            });
            other.items.forEach((item, index) => {
              if (matched.has(index)) return;
              const label = `${path}[${options.arrayKey}=${nodeSummary(objectEntries(item as Extract<JsonNode, { type: "object" }>).get(options.arrayKey!)!)}]`;
              push({ kind: "added", path: label, after: preview(item), afterType: nodeTypeLabel(item) });
            });
            return;
          }
        }
        const shared = Math.min(a.items.length, other.items.length);
        for (let i = 0; i < shared; i++) walk(a.items[i], other.items[i], pathSegment(path, i));
        for (let i = shared; i < a.items.length; i++) push({ kind: "removed", path: pathSegment(path, i), before: preview(a.items[i]), beforeType: nodeTypeLabel(a.items[i]) });
        for (let i = shared; i < other.items.length; i++) push({ kind: "added", path: pathSegment(path, i), after: preview(other.items[i]), afterType: nodeTypeLabel(other.items[i]) });
      }
    }
  }

  walk(left, right, "$");
  const structural = summary.added + summary.removed + summary.changed + summary.type;
  return {
    differences,
    summary,
    truncated,
    structurallyEqual: structural === 0,
    textuallyEqual: stringifyJson(left) === stringifyJson(right),
  };
}

export type BreakingLevel = "breaking" | "potential" | "safe";

/**
 * Heuristic API compatibility classification for a difference between an old
 * (left) and new (right) response. Not a compatibility guarantee.
 */
export function breakingLevel(diff: JsonDifference): { level: BreakingLevel; reason: string } {
  switch (diff.kind) {
    case "removed": return { level: "breaking", reason: "Clients reading this field will no longer find it." };
    case "type":
      if (diff.afterType === "null") return { level: "potential", reason: "Field became null. Clients that expect a value may fail." };
      if (diff.beforeType === "null") return { level: "potential", reason: "Field was null and now has a value. Usually compatible if clients handle both." };
      if ((diff.beforeType === "integer" && diff.afterType === "number") || (diff.beforeType === "number" && diff.afterType === "integer")) {
        return { level: "potential", reason: "Numeric precision changed between integer and decimal." };
      }
      return { level: "breaking", reason: `Type changed from ${diff.beforeType} to ${diff.afterType}.` };
    case "added": return { level: "safe", reason: "New field. Usually compatible for clients that ignore unknown fields." };
    case "changed": return { level: "safe", reason: "Value changed. Review if clients depend on specific values such as enums or IDs." };
    case "order": return { level: "safe", reason: "Key order is not significant in JSON objects." };
  }
}

export function differenceReport(result: CompareResult, title = "JSON comparison report") {
  const lines = [
    `# ${title}`,
    "",
    `Structurally equal: ${result.structurallyEqual ? "yes" : "no"}`,
    `Textually equal (formatted): ${result.textuallyEqual ? "yes" : "no"}`,
    `Added: ${result.summary.added} · Removed: ${result.summary.removed} · Changed: ${result.summary.changed} · Type changes: ${result.summary.type}${result.summary.order ? ` · Key order: ${result.summary.order}` : ""}`,
    "",
  ];
  for (const diff of result.differences) {
    const detail = diff.kind === "added" ? `→ ${diff.after}`
      : diff.kind === "removed" ? `← ${diff.before}`
      : diff.kind === "order" ? "key order differs"
      : `${diff.before} → ${diff.after}${diff.kind === "type" ? ` (${diff.beforeType} → ${diff.afterType})` : ""}`;
    lines.push(`- [${diff.kind}] ${diff.path}: ${detail}`);
  }
  if (result.truncated) lines.push("", "Report truncated: too many differences.");
  return lines.join("\n") + "\n";
}
