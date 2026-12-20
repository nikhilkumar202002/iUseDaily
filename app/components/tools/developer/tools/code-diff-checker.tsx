"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { diffCode, unifiedPatch, type CodeDiff, type DiffRow } from "@/src/components/tools/processors/developer/code-diff";
import { CheckField, CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, StatList, fieldClass, useDebounced } from "../ui";

const sampleA = `export function loadConfig(env) {
  const timeout = 3000;
  const retries = 2;
  if (!env.API_URL) {
    throw new Error("API_URL is required");
  }
  return { url: env.API_URL, timeout, retries };
}
`;
const sampleB = `export function loadConfig(env) {
  const timeout = Number(env.TIMEOUT ?? 5000);
  const retries = 2;
  if (!env.API_URL) {
    throw new Error("API_URL is required");
  }
  const headers = { "User-Agent": "example-client/1.0" };
  return { url: env.API_URL, timeout, retries, headers };
}
`;

const rowStyle: Record<DiffRow["kind"], [string, string]> = {
  same: ["", ""],
  added: ["bg-muted/40", "bg-emerald-50 dark:bg-emerald-950/50"],
  removed: ["bg-red-50 dark:bg-red-950/50", "bg-muted/40"],
  changed: ["bg-red-50 dark:bg-red-950/50", "bg-emerald-50 dark:bg-emerald-950/50"],
};

export default function CodeDiffChecker() {
  const [original, setOriginal] = useState("");
  const [modified, setModified] = useState("");
  const [view, setView] = useState<"split" | "unified">("split");
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [names, setNames] = useState<[string, string]>(["original.txt", "modified.txt"]);
  const [importError, setImportError] = useState<string>();
  const a = useDebounced(original, 300);
  const b = useDebounced(modified, 300);

  const resultObservation = useMemo(() => measureToolResult((): { diff?: CodeDiff; patch?: string; error?: string } | undefined => {
    if (!a && !b) return undefined;
    try {
      return { diff: diffCode(a, b, ignoreWhitespace), patch: unifiedPatch(a, b, names, ignoreWhitespace) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }), [a, b, ignoreWhitespace, names]);
  const result = resultObservation.value;
  useToolResult("compare", resultObservation, result ? (Boolean(result.diff) ? "complete" : "invalid_input") : false);
  const diff = result?.diff;

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 lg:grid-cols-2">
        {([[original, setOriginal, "Original", 0], [modified, setModified, "Modified", 1]] as const).map(([value, set, title, index]) => (
          <EditorPanel key={title} title={title} actions={<>
            <ImportButton accept="text/*,.js,.ts,.tsx,.jsx,.json,.css,.html,.py,.java,.go,.rs,.sql,.md,.yml,.yaml,.xml,.sh,.txt" maxBytes={1024 * 1024}
              onLoad={(text, name) => { setImportError(undefined); set(text); setNames((current) => index === 0 ? [name, current[1]] : [current[0], name]); }} onError={setImportError} />
            <ResetButton onClick={() => set("")} />
          </>}>
            <CodeEditor value={value} onChange={set} label={`${title} code`} height="h-64" />
          </EditorPanel>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <SampleButton onClick={() => { setOriginal(sampleA); setModified(sampleB); setNames(["config.js", "config.js"]); }} />
        <Segmented label="View" value={view} onChange={setView} size="sm" options={[["split", "Side by side"], ["unified", "Unified"]]} />
        <CheckField label="Ignore leading and trailing spaces" checked={ignoreWhitespace} onChange={setIgnoreWhitespace} />
        <label className="grid gap-1 text-sm font-medium">Patch file name
          <input value={names[1]} maxLength={120} onChange={(event) => setNames([event.target.value || "file", event.target.value || "file"])} className={`${fieldClass} w-48 font-mono`} />
        </label>
      </div>
      {importError && <Notice tone="error" role="alert">{importError}</Notice>}
      {result?.error && <Notice tone="error" role="alert">{result.error}</Notice>}
      {diff && (
        <>
          <StatList items={[["Added lines", diff.added], ["Removed lines", diff.removed], ["Changed lines", diff.changed], ["Unchanged", diff.unchanged]]} />
          {diff.identical
            ? <Notice tone="ok" role="status">No differences{ignoreWhitespace ? " (leading and trailing spaces ignored)" : ""}.</Notice>
            : (
              <section aria-label="Differences" className="max-h-[36rem] overflow-auto rounded-xl border border-border font-mono text-[12.5px] leading-relaxed">
                {view === "split" ? (
                  <table className="w-full table-fixed border-collapse">
                    <colgroup><col className="w-12" /><col /><col className="w-12" /><col /></colgroup>
                    <tbody>
                      {diff.rows.map((row, index) => (
                        <tr key={index} className="align-top">
                          <td className={`select-none border-r border-border px-2 text-right text-muted-foreground ${rowStyle[row.kind][0]}`}>{row.leftNumber ?? ""}</td>
                          <td className={`whitespace-pre-wrap break-all px-2 ${rowStyle[row.kind][0]}`}>{row.left !== undefined && row.kind !== "same" ? <span className="sr-only">Removed: </span> : null}{row.left ?? ""}</td>
                          <td className={`select-none border-x border-border px-2 text-right text-muted-foreground ${rowStyle[row.kind][1]}`}>{row.rightNumber ?? ""}</td>
                          <td className={`whitespace-pre-wrap break-all px-2 ${rowStyle[row.kind][1]}`}>{row.right !== undefined && row.kind !== "same" ? <span className="sr-only">Added: </span> : null}{row.right ?? ""}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full border-collapse">
                    <tbody>
                      {diff.rows.flatMap((row, index) => {
                        const lines: [string, number | undefined, number | undefined, string, string][] = [];
                        if (row.kind === "same") lines.push([" ", row.leftNumber, row.rightNumber, row.left ?? "", ""]);
                        if (row.kind === "removed" || row.kind === "changed") lines.push(["-", row.leftNumber, undefined, row.left ?? "", "bg-red-50 dark:bg-red-950/50"]);
                        if (row.kind === "added" || row.kind === "changed") lines.push(["+", undefined, row.rightNumber, row.right ?? "", "bg-emerald-50 dark:bg-emerald-950/50"]);
                        return lines.map(([sign, l, r, text, style], j) => (
                          <tr key={`${index}-${j}`} className={style}>
                            <td className="w-12 select-none px-2 text-right text-muted-foreground">{l ?? ""}</td>
                            <td className="w-12 select-none border-r border-border px-2 text-right text-muted-foreground">{r ?? ""}</td>
                            <td className="w-6 select-none px-1 text-center" aria-label={sign === "+" ? "added" : sign === "-" ? "removed" : undefined}>{sign}</td>
                            <td className="whitespace-pre-wrap break-all pr-2">{text}</td>
                          </tr>
                        ));
                      })}
                    </tbody>
                  </table>
                )}
              </section>
            )}
          {!diff.identical && result?.patch && (
            <EditorPanel title="Unified diff (patch)" actions={<><CopyButton text={result.patch} /><DownloadButton text={result.patch} filename={`${names[1].replace(/[^\w.-]+/g, "-")}.patch`} mime="text/x-diff" /></>}>
              <pre className="max-h-64 overflow-auto rounded-xl border border-border bg-muted/30 p-3 font-mono text-xs">{result.patch}</pre>
            </EditorPanel>
          )}
        </>
      )}
    </div>
  );
}
