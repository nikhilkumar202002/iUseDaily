"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { JsonSyntaxError, nodeSummary, parseJson, type JsonNode, type JsonParseResult } from "@/src/components/tools/processors/developer/json";
import { Notice, useDebounced, type EditorMarker } from "./ui";

export type ParsedJson = { result?: JsonParseResult; error?: string; markers: EditorMarker[] };

/** Parses JSON (debounced) and exposes editor markers for syntax errors. */
export function useParsedJson(input: string, delay = 200): ParsedJson {
  const debounced = useDebounced(input, input.length > 200_000 ? 500 : delay);
  return useMemo(() => {
    if (!debounced.trim()) return { markers: [] };
    try {
      return { result: parseJson(debounced), markers: [] };
    } catch (error) {
      if (error instanceof JsonSyntaxError) return { error: error.message, markers: [{ line: error.line, column: error.column, message: error.message }] };
      return { error: (error as Error).message, markers: [] };
    }
  }, [debounced]);
}

export function JsonWarnings({ result }: { result?: JsonParseResult }) {
  if (!result) return null;
  return (
    <>
      {result.duplicates.length > 0 && (
        <Notice tone="warn">
          Duplicate keys found: {result.duplicates.slice(0, 5).map(({ path, key, count }) => `${path} → “${key}” ×${count}`).join(", ")}
          {result.duplicates.length > 5 ? ` and ${result.duplicates.length - 5} more` : ""}. All members are kept here, but most parsers keep only the last value, so data can be lost.
        </Notice>
      )}
      {result.imprecise.length > 0 && (
        <Notice tone="info">
          {result.imprecise.length} number{result.imprecise.length === 1 ? "" : "s"} such as {result.imprecise.slice(0, 3).join(", ")} cannot be represented exactly by JavaScript numbers.
          They are kept exactly as written here, but JSON.parse in other code would round them.
        </Notice>
      )}
    </>
  );
}

const typeColour: Record<JsonNode["type"], string> = {
  string: "text-emerald-700 dark:text-emerald-300",
  number: "text-amber-700 dark:text-amber-300",
  boolean: "text-violet-700 dark:text-violet-300",
  null: "text-muted-foreground",
  object: "text-muted-foreground",
  array: "text-muted-foreground",
};

const pageSize = 100;

function TreeNode({ name, node, depth, openDepth }: { name: string; node: JsonNode; depth: number; openDepth: number }) {
  const [open, setOpen] = useState(depth < openDepth);
  const [shown, setShown] = useState(pageSize);
  const container = node.type === "object" || node.type === "array";
  const label = <span className="font-medium text-blue-700 dark:text-blue-300">{name}</span>;
  if (!container) {
    return (
      <li className="flex min-w-0 gap-1.5 py-0.5 pl-5">
        {label}<span className="text-muted-foreground">:</span>
        <span className={`min-w-0 break-all ${typeColour[node.type]}`}>{nodeSummary(node)}</span>
      </li>
    );
  }
  const children = node.type === "object"
    ? node.members.map(({ key, value }) => [key, value] as const)
    : node.items.map((value, index) => [String(index), value] as const);
  return (
    <li className="py-0.5">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-7 items-center gap-1 rounded text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary">
        <ChevronRight aria-hidden="true" className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} />
        {label}<span className="text-muted-foreground">{node.type === "object" ? `{${children.length}}` : `[${children.length}]`}</span>
      </button>
      {open && (
        <ul className="ml-2 border-l border-border pl-2">
          {children.slice(0, shown).map(([key, value], index) => (
            <TreeNode key={`${index}-${key}`} name={key} node={value} depth={depth + 1} openDepth={openDepth} />
          ))}
          {children.length > shown && (
            <li className="py-1 pl-5">
              <button type="button" onClick={() => setShown(shown + pageSize)} className="text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
                Show {Math.min(pageSize, children.length - shown)} more of {children.length - shown} remaining
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

/** Collapsible JSON tree. Children render only when expanded; large lists are paged. */
export function JsonTree({ root, nodes }: { root: JsonNode; nodes: number }) {
  const [openDepth, setOpenDepth] = useState(2);
  const [version, setVersion] = useState(0);
  const expandAll = nodes > 5000 ? 4 : 64;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className="min-h-8 rounded-lg border border-border px-2.5 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
          onClick={() => { setOpenDepth(expandAll); setVersion(version + 1); }}>
          {nodes > 5000 ? "Expand 4 levels" : "Expand all"}
        </button>
        <button type="button" className="min-h-8 rounded-lg border border-border px-2.5 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
          onClick={() => { setOpenDepth(1); setVersion(version + 1); }}>
          Collapse all
        </button>
      </div>
      <ul key={version} aria-label="JSON tree" className="max-h-[32rem] overflow-auto rounded-xl border border-border bg-background p-2 font-mono text-[13px] leading-relaxed">
        <TreeNode name="$" node={root} depth={0} openDepth={openDepth} />
      </ul>
    </div>
  );
}
