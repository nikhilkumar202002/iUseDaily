"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { breakingLevel, compareJson, differenceReport, type ArrayMode, type DifferenceKind, type JsonDifference } from "@/src/components/tools/processors/developer/json-compare";
import { JsonWarnings, useParsedJson } from "./json-view";
import {
  CheckField, CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, StatList, fieldClass,
} from "./ui";

const kindStyle: Record<DifferenceKind, string> = {
  added: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  removed: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  changed: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  type: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  order: "bg-muted text-muted-foreground",
};
const levelStyle = {
  breaking: "bg-red-600 text-white",
  potential: "bg-amber-500 text-black",
  safe: "bg-emerald-600 text-white",
};

const samples = {
  json: [
    `{\n  "name": "iUseDaily",\n  "version": "1.4.0",\n  "features": { "beta": false, "darkMode": true },\n  "tags": ["tools", "browser"],\n  "limits": { "files": 20 }\n}`,
    `{\n  "version": "1.5.0",\n  "name": "iUseDaily",\n  "features": { "beta": true, "darkMode": true },\n  "tags": ["browser", "tools", "developer"],\n  "limits": { "files": 20, "maxUsers": 5 }\n}`,
  ],
  api: [
    `{\n  "user": { "id": 1024, "name": "Asha Test", "email": "asha@example.com", "phone": "+1-555-0100", "roles": ["editor"] },\n  "items": [{ "id": "a1", "price": 10 }, { "id": "b2", "price": 20 }],\n  "next": "/v1/users?page=2"\n}`,
    `{\n  "user": { "id": "1024", "name": "Asha Test", "email": "asha@example.com", "avatarUrl": "https://example.com/a.png", "roles": null },\n  "items": [{ "id": "b2", "price": 25 }, { "id": "a1", "price": 10 }],\n  "next": "/v1/users?page=2"\n}`,
  ],
};

function detail(diff: JsonDifference) {
  if (diff.kind === "added") return <>→ <span className="text-emerald-700 dark:text-emerald-300">{diff.after}</span></>;
  if (diff.kind === "removed") return <>← <span className="text-red-700 dark:text-red-300">{diff.before}</span></>;
  if (diff.kind === "order") return <>Key order differs</>;
  return <><span className="text-red-700 dark:text-red-300">{diff.before}</span> → <span className="text-emerald-700 dark:text-emerald-300">{diff.after}</span>{diff.kind === "type" && <span className="text-muted-foreground"> ({diff.beforeType} → {diff.afterType})</span>}</>;
}

export function JsonCompareWorkspace({ mode }: { mode: "json" | "api" }) {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [arrayMode, setArrayMode] = useState<ArrayMode>(mode === "api" ? "key" : "index");
  const [arrayKey, setArrayKey] = useState("id");
  const [reportKeyOrder, setReportKeyOrder] = useState(false);
  const [filter, setFilter] = useState<DifferenceKind | "all" | "breaking">("all");
  const [importError, setImportError] = useState<string>();
  const a = useParsedJson(left);
  const b = useParsedJson(right);
  const labels = mode === "api" ? ["Old response (before)", "New response (after)"] : ["Original JSON", "Changed JSON"];

  const resultObservation = useMemo(() => measureToolResult(() => {
    if (!a.result || !b.result) return undefined;
    return compareJson(a.result.root, b.result.root, { arrayMode, arrayKey: arrayKey.trim(), reportKeyOrder });
  }), [a.result, b.result, arrayMode, arrayKey, reportKeyOrder]);
  const result = resultObservation.value;
  useToolResult("compare", resultObservation, result ? "complete" : a.error || b.error ? "invalid_input" : false);

  const rows = useMemo(() => (result?.differences ?? []).map((diff) => ({ diff, risk: breakingLevel(diff) })), [result]);
  const visible = rows.filter(({ diff, risk }) => filter === "all" ? true : filter === "breaking" ? risk.level !== "safe" : diff.kind === filter);
  const report = result ? differenceReport(result, mode === "api" ? "API response comparison" : "JSON comparison report") + (mode === "api"
    ? "\n## Compatibility heuristics\n\n" + rows.filter(({ risk }) => risk.level !== "safe").map(({ diff, risk }) => `- [${risk.level}] ${diff.path}: ${risk.reason}`).join("\n") + "\n\nHeuristics only — not a compatibility guarantee.\n"
    : "") : "";
  const breaking = rows.filter(({ risk }) => risk.level === "breaking").length;
  const potential = rows.filter(({ risk }) => risk.level === "potential").length;

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 lg:grid-cols-2">
        {([[left, setLeft, a, labels[0], 0], [right, setRight, b, labels[1], 1]] as const).map(([value, set, parsed, label, index]) => (
          <EditorPanel key={label} title={label} actions={<>
            <ImportButton accept=".json,application/json,text/plain" onLoad={(text) => { setImportError(undefined); set(text); }} onError={setImportError} />
            <ResetButton onClick={() => set("")} />
          </>} status={parsed.error ? <span className="text-red-700 dark:text-red-300">{parsed.error}</span> : parsed.result ? "Valid JSON" : "Paste JSON or import a file."}>
            <CodeEditor value={value} onChange={set} language="json" label={label} markers={parsed.markers} height="h-72" placeholder={index === 0 ? "Paste the original JSON" : "Paste the changed JSON"} />
          </EditorPanel>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <SampleButton onClick={() => { setLeft(samples[mode][0]); setRight(samples[mode][1]); }} />
        <Segmented label="Compare arrays" value={arrayMode} onChange={setArrayMode} size="sm" options={[["index", "By position"], ["unordered", "Ignore order"], ["key", "By key"]]} />
        {arrayMode === "key" && (
          <label className="grid gap-1 text-sm font-medium">Match objects by
            <input value={arrayKey} onChange={(event) => setArrayKey(event.target.value)} maxLength={60} className={`${fieldClass} w-36 font-mono`} />
          </label>
        )}
        <CheckField label="Report key order changes" checked={reportKeyOrder} onChange={setReportKeyOrder} />
      </div>
      <p className="text-xs text-muted-foreground">
        Object key order is ignored when comparing values. {arrayMode === "key" ? `Arrays whose items all have a “${arrayKey || "…"}” value are matched by it; other arrays fall back to position.` : arrayMode === "unordered" ? "Array items are matched by content, so reordering is not a change." : "Array items are compared by index."}
      </p>

      {importError && <Notice tone="error" role="alert">{importError}</Notice>}
      <JsonWarnings result={a.result} />
      <JsonWarnings result={b.result} />

      {result && (
        <section aria-labelledby="compare-results" className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="compare-results" className="text-base font-semibold">Differences</h3>
            <div className="flex flex-wrap gap-1.5">
              <CopyButton text={report} label="Copy report" />
              <DownloadButton text={report} filename={mode === "api" ? "api-response-diff.md" : "json-diff.md"} mime="text/markdown" label="Download report" />
            </div>
          </div>
          <StatList items={[
            ["Added", result.summary.added], ["Removed", result.summary.removed], ["Changed", result.summary.changed], ["Type changes", result.summary.type],
          ]} />
          {result.structurallyEqual
            ? <Notice tone="ok" role="status">The documents are structurally identical{result.textuallyEqual ? " and their formatted text is the same." : ", although their text differs (formatting or key order)."}</Notice>
            : mode === "api" && <Notice tone={breaking ? "error" : potential ? "warn" : "ok"} role="status">
                {breaking} likely breaking and {potential} potentially breaking change{breaking + potential === 1 ? "" : "s"} detected. These are heuristics based on two samples, not a compatibility guarantee.
              </Notice>}
          {!result.structurallyEqual && (
            <>
              <Segmented label="Show" value={filter} onChange={setFilter} size="sm" options={[
                ["all", `All (${rows.length})`], ...(mode === "api" ? [["breaking", "Risky"] as const] : []),
                ["added", "Added"], ["removed", "Removed"], ["changed", "Changed"], ["type", "Type"],
              ]} />
              <ul className="max-h-[28rem] divide-y divide-border overflow-auto rounded-xl border border-border text-[13px]">
                {visible.map(({ diff, risk }, index) => (
                  <li key={`${diff.path}-${index}`} className="grid gap-1 px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold uppercase ${kindStyle[diff.kind]}`}>{diff.kind === "type" ? "type change" : diff.kind}</span>
                      {mode === "api" && diff.kind !== "order" && <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${levelStyle[risk.level]}`}>{risk.level}</span>}
                      <code className="break-all font-mono text-blue-700 dark:text-blue-300">{diff.path}</code>
                    </div>
                    <div className="break-all font-mono text-xs">{detail(diff)}</div>
                    {mode === "api" && risk.level !== "safe" && <p className="text-xs text-muted-foreground">{risk.reason}</p>}
                  </li>
                ))}
                {!visible.length && <li className="px-3 py-4 text-center text-muted-foreground">No differences of this kind.</li>}
              </ul>
              {result.truncated && <Notice tone="warn">Only the first 5,000 differences are listed.</Notice>}
            </>
          )}
        </section>
      )}
    </div>
  );
}
