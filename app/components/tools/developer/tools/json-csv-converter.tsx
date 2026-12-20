"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { csvToJson, delimiters, jsonToCsv, type Delimiter } from "@/src/components/tools/processors/developer/csv-json";
import { fromJs, stringifyJson } from "@/src/components/tools/processors/developer/json";
import { JsonWarnings, useParsedJson } from "../json-view";
import { CheckField, CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, useDebounced } from "../ui";

const sampleJsonInput = `[
  { "id": "00123", "name": "Asha Test", "email": "asha@example.com", "active": true, "balance": -42.5, "address": { "city": "Pune", "zip": "411001" }, "tags": ["vip", "beta"] },
  { "id": "00456", "name": "=HYPERLINK(\\"http://example.com\\")", "email": "ravi@example.org", "active": false, "balance": 1200, "address": { "city": "Leeds", "zip": "LS1 4AP" }, "tags": [] }
]`;
const sampleCsvInput = `id,name,address.city,address.zip,active,score
00123,Asha Test,Pune,411001,true,98.5
00456,"Mockford, Ravi",Leeds,LS1 4AP,false,
`;
const delimiterOptions = [[",", "Comma"], ["\t", "Tab"], [";", "Semicolon"], ["|", "Pipe"]] as const;

export default function JsonCsvConverter() {
  const [direction, setDirection] = useState<"json-csv" | "csv-json">("json-csv");
  const [input, setInput] = useState("");
  const [delimiter, setDelimiter] = useState<Delimiter>(delimiters.comma);
  const [autoDelimiter, setAutoDelimiter] = useState(true);
  const [header, setHeader] = useState(true);
  const [flatten, setFlatten] = useState(true);
  const [arrays, setArrays] = useState<"json" | "columns">("json");
  const [inferTypes, setInferTypes] = useState(false);
  const [emptyAsNull, setEmptyAsNull] = useState(false);
  const [unflatten, setUnflatten] = useState(true);
  const [bom, setBom] = useState(true);
  const [importError, setImportError] = useState<string>();
  const parsed = useParsedJson(direction === "json-csv" ? input : "");
  const csvInput = useDebounced(direction === "csv-json" ? input : "", 250);

  const resultObservation = useMemo(() => measureToolResult(() => {
    try {
      if (direction === "json-csv") {
        if (!parsed.result) return undefined;
        const out = jsonToCsv(parsed.result.root, { delimiter, arrays, flatten, header });
        return { text: out.csv, preview: out.preview, info: `${out.rows} rows · ${out.columns.length} columns`, nestedKept: out.nestedKept };
      }
      if (!csvInput.trim()) return undefined;
      const out = csvToJson(csvInput, { delimiter: autoDelimiter ? undefined : delimiter, header, inferTypes, emptyAsNull, unflatten });
      return {
        text: stringifyJson(fromJs(out.records), { indent: 2 }) + "\n",
        info: `${out.records.length} records · ${out.headers.length} columns · delimiter ${JSON.stringify(out.delimiter)}`,
        uneven: out.uneven, conflict: out.unflattenConflict,
      };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }), [direction, parsed.result, csvInput, delimiter, autoDelimiter, arrays, flatten, header, inferTypes, emptyAsNull, unflatten]);
  const result = resultObservation.value;
  useToolResult("convert", resultObservation, result ? (!result.error ? "complete" : "invalid_input") : false);

  const download = result?.text ? (direction === "json-csv" && bom ? "﻿" + result.text : result.text) : "";

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Direction" value={direction} onChange={(value) => { setDirection(value); setInput(""); }} options={[["json-csv", "JSON → CSV"], ["csv-json", "CSV → JSON"]]} />
        {direction === "csv-json" && <CheckField label="Detect delimiter" checked={autoDelimiter} onChange={setAutoDelimiter} />}
        {(direction === "json-csv" || !autoDelimiter) && <Segmented label="Delimiter" value={delimiter} onChange={setDelimiter} size="sm" options={delimiterOptions} />}
        <CheckField label={direction === "json-csv" ? "Header row" : "First row is a header"} checked={header} onChange={setHeader} />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        {direction === "json-csv" ? (
          <>
            <CheckField label="Flatten nested objects (a.b)" checked={flatten} onChange={setFlatten} />
            <Segmented label="Arrays" value={arrays} onChange={setArrays} size="sm" options={[["json", "Keep as JSON text"], ["columns", "Expand to columns"]]} />
            <CheckField label="UTF-8 BOM in download (Excel)" checked={bom} onChange={setBom} />
          </>
        ) : (
          <>
            <CheckField label="Detect numbers and booleans" checked={inferTypes} onChange={setInferTypes} />
            <CheckField label="Empty cells as null" checked={emptyAsNull} onChange={setEmptyAsNull} />
            <CheckField label="Rebuild nested objects from a.b headers" checked={unflatten} onChange={setUnflatten} />
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title={direction === "json-csv" ? "JSON array" : "CSV"} actions={<>
          <ImportButton accept={direction === "json-csv" ? ".json,application/json" : ".csv,.tsv,.txt,text/csv"} onLoad={(text) => { setImportError(undefined); setInput(text); }} onError={setImportError} />
          <SampleButton onClick={() => setInput(direction === "json-csv" ? sampleJsonInput : sampleCsvInput)} />
          <ResetButton onClick={() => setInput("")} />
        </>}>
          <CodeEditor value={input} onChange={setInput} language={direction === "json-csv" ? "json" : "text"} markers={parsed.markers} label="Input" height="h-80" />
        </EditorPanel>
        <EditorPanel title={direction === "json-csv" ? "CSV" : "JSON"} actions={<>
          <CopyButton text={result?.text ?? ""} />
          <DownloadButton text={download} filename={direction === "json-csv" ? (delimiter === "\t" ? "data.tsv" : "data.csv") : "data.json"} mime={direction === "json-csv" ? "text/csv" : "application/json"} />
        </>} status={result?.info}>
          <CodeEditor value={result?.text ?? ""} readOnly language={direction === "json-csv" ? "text" : "json"} label="Output" height="h-80" />
        </EditorPanel>
      </div>

      {importError && <Notice tone="error" role="alert">{importError}</Notice>}
      {parsed.error && <Notice tone="error" role="alert">Invalid JSON: {parsed.error}</Notice>}
      <JsonWarnings result={parsed.result} />
      {result?.error && <Notice tone="error" role="alert">{result.error}</Notice>}
      {result && "nestedKept" in result && result.nestedKept! > 0 && <Notice tone="info">{result.nestedKept} nested value{result.nestedKept === 1 ? " was" : "s were"} written as JSON text so no data is lost.</Notice>}
      {result && "uneven" in result && result.uneven! > 0 && <Notice tone="warn">{result.uneven} row{result.uneven === 1 ? " has" : "s have"} a different number of cells than the widest row. Missing cells are empty.</Notice>}
      {result && "conflict" in result && result.conflict && <Notice tone="warn">Headers such as “a” and “a.b” conflict, so dotted headers were kept as flat keys.</Notice>}
      {direction === "json-csv" && <Notice tone="info">Text cells starting with =, +, -, @ or a tab are prefixed with an apostrophe so spreadsheets do not run them as formulas. Numbers keep their exact digits; IDs such as 00123 stay text.</Notice>}

      {direction === "json-csv" && result && "preview" in result && result.preview && (
        <section aria-labelledby="csv-preview" className="grid gap-2">
          <h3 id="csv-preview" className="text-sm font-semibold">Preview (first 50 rows)</h3>
          <div className="max-h-80 overflow-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-border">
                {result.preview.map((row, index) => (
                  <tr key={index} className={index === 0 && header ? "bg-muted font-semibold" : ""}>
                    {row.map((value, cell) => <td key={cell} className="max-w-60 truncate px-2 py-1.5 font-mono" title={value}>{value}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
