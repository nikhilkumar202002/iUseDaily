"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { sampleJson, searchJson, stringifyJson } from "@/src/components/tools/processors/developer/json";
import { JsonTree, JsonWarnings, useParsedJson } from "../json-view";
import {
  CheckField, CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, StatList, fieldClass,
} from "../ui";

type Indent = "2" | "4" | "tab" | "min";

export default function JsonFormatter() {
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState<Indent>("2");
  const [sortKeys, setSortKeys] = useState(false);
  const [view, setView] = useState<"code" | "tree">("code");
  const [query, setQuery] = useState("");
  const [importError, setImportError] = useState<string>();
  const parsed = useParsedJson(input);
  const { result } = parsed;

  const outputObservation = useMemo(() => measureToolResult(() => {
    if (!result) return "";
    const size = indent === "min" ? 0 : indent === "tab" ? "\t" : Number(indent);
    return stringifyJson(result.root, { indent: size, sortKeys }) + (indent === "min" ? "" : "\n");
  }), [result, indent, sortKeys]);
  const output = outputObservation.value;
  useToolResult("format", outputObservation, output ? "complete" : parsed.error ? "invalid_input" : false);
  const hits = useMemo(() => (result && query.trim() ? searchJson(result.root, query.trim(), 200) : []), [result, query]);

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel
          title="JSON input"
          actions={<>
            <ImportButton accept=".json,application/json,text/plain" onLoad={(text) => { setImportError(undefined); setInput(text); }} onError={setImportError} />
            <SampleButton label="Load sample JSON" onClick={() => { setImportError(undefined); setQuery(""); setInput(sampleJson); }} />
            <ResetButton onClick={() => setInput("")} />
          </>}
          status={input ? `${input.length.toLocaleString("en-US")} characters` : "Paste JSON, import a file or load the sample."}
        >
          <CodeEditor value={input} onChange={setInput} language="json" label="JSON input" markers={parsed.markers} height="h-[26rem]" placeholder='{"paste": "your JSON here"}' />
        </EditorPanel>

        <EditorPanel
          title="Formatted output"
          actions={<>
            <CopyButton text={output} />
            <DownloadButton text={output} filename={indent === "min" ? "formatted.min.json" : "formatted.json"} mime="application/json" />
          </>}
        >
          {view === "code" || !result
            ? <CodeEditor value={output} language="json" readOnly label="Formatted JSON output" height="h-[26rem]" />
            : <JsonTree root={result.root} nodes={result.nodes} />}
        </EditorPanel>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Indentation" value={indent} onChange={setIndent} size="sm" options={[["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tabs"], ["min", "Minify"]]} />
        <Segmented label="View" value={view} onChange={setView} size="sm" options={[["code", "Code"], ["tree", "Tree"]]} />
        <CheckField label="Sort object keys" checked={sortKeys} onChange={setSortKeys} />
      </div>

      {importError && <Notice tone="error" role="alert">{importError}</Notice>}
      {parsed.error
        ? <Notice tone="error" role="alert">Invalid JSON: {parsed.error}</Notice>
        : result && <Notice tone="ok" role="status">Valid JSON.</Notice>}
      <JsonWarnings result={result} />

      {result && (
        <>
          <StatList items={[
            ["Root type", result.root.type],
            ["Values", result.nodes.toLocaleString("en-US")],
            ["Max depth", result.depth],
            ["Output size", `${new Blob([output]).size.toLocaleString("en-US")} bytes`],
          ]} />
          <section aria-labelledby="json-search" className="grid gap-2">
            <label id="json-search" htmlFor="json-search-input" className="text-sm font-semibold">Search keys and values</label>
            <input id="json-search-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={200} placeholder="e.g. email or 00123" className={`${fieldClass} max-w-md`} />
            {query.trim() && (
              <div role="status" className="text-xs text-muted-foreground">{hits.length === 200 ? "Showing the first 200 matches" : `${hits.length} match${hits.length === 1 ? "" : "es"}`}</div>
            )}
            {hits.length > 0 && (
              <ul className="max-h-72 divide-y divide-border overflow-auto rounded-xl border border-border font-mono text-[13px]">
                {hits.map((hit) => (
                  <li key={`${hit.path}-${hit.match}`} className="grid gap-0.5 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
                    <span className="break-all text-blue-700 dark:text-blue-300">{hit.path}</span>
                    <span className="break-all text-muted-foreground">{hit.preview}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
