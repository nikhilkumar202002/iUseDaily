"use client";

import { useEffect, useRef, useState } from "react";
import { FileUpload, ToolError } from "@/src/components/tools/shared";
import { importTable } from "@/src/components/tools/processors/tabular/browser";
import { delimiters, tableLimits, type Delimiter, type TableSheet } from "@/src/components/tools/processors/tabular/delimited";
import { SelectField, TextField, buttonClass, hintClass } from "./controls";

export type ImportedTable = { name: string; bytes: number; sheets: TableSheet[] };

export function TableImporter({ label, onImport, allowXlsx = true, sample }: {
  label: string; onImport: (table: ImportedTable) => void; allowXlsx?: boolean;
  sample?: { label: string; name: string; csv: string };
}) {
  const [delimiter, setDelimiter] = useState("auto");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const job = useRef<AbortController>(null);
  const accept = useRef(onImport);
  useEffect(() => { accept.current = onImport; }, [onImport]);
  useEffect(() => () => job.current?.abort(), []);
  async function read(file?: File, separator = delimiters[delimiter as keyof typeof delimiters] as Delimiter | undefined) {
    if (!file || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setError("");
    try {
      if (!allowXlsx && /\.xlsx$/i.test(file.name)) throw new Error("Choose a CSV or TSV file.");
      const sheets = await importTable(file, separator, controller.signal);
      if (!controller.signal.aborted) accept.current({ name: file.name, bytes: file.size, sheets });
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not read the table.");
    } finally {
      if (job.current === controller) {
        job.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  }

  return <div className="grid gap-3 md:grid-cols-2">
    <div className="min-w-0 space-y-2">
      {/* An auto-height wrapper keeps FileUpload's h-full from filling the stretched grid column and overlapping the hint. */}
      <div>
        <FileUpload accept={allowXlsx ? ".xlsx,.csv,.tsv" : ".csv,.tsv"} multiple={false} maxSizeMB={tableLimits.bytes / 1024 ** 2} compact
          isReading={busy} browseLabel={label} title="Drop a table file here"
          acceptedTypesLabel={allowXlsx ? "XLSX, CSV or TSV" : "CSV or TSV"} onFilesSelected={([file]) => void read(file)} />
      </div>
      <p className={hintClass}>Up to 5 MiB, 10,000 data rows, 80 columns and 240,000 cells. XLSX files can contain up to 16 worksheets and expand to 24 MiB.</p>
      {sample && <button className={buttonClass} type="button" disabled={busy}
        onClick={() => void read(new File([sample.csv], sample.name, { type: "text/csv" }), ",")}>{sample.label}</button>}
    </div>
    <div className="min-w-0 space-y-2">
      <SelectField label="Import delimiter" value={delimiter} choices={[
        ["auto", "Detect automatically"], ["comma", "Comma"], ["tab", "Tab"], ["semicolon", "Semicolon"], ["pipe", "Pipe"],
      ]} onChange={setDelimiter} />
      <TextField label="Paste tabular data" value={text} multiline max={tableLimits.bytes} onChange={setText} />
      <button className={buttonClass} type="button" disabled={!text.trim() || busy} onClick={() => {
        void read(new File([text], "Clipboard.csv", { type: "text/csv" }));
        setText("");
      }}>Import pasted data</button>
    </div>
    {error && <ToolError className="md:col-span-2" title="Could not import the table" message={error} onDismiss={() => setError("")} />}
  </div>;
}
