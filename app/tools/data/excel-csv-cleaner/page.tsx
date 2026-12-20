"use client";

import { analyticsFileFormat, beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { sampleInventoryCsv } from "@/app/config/business-samples";
import { DataTable } from "@/app/components/tools/business/data-table";
import { LocalPresets } from "@/app/components/tools/business/local-presets";
import { TableImporter, type ImportedTable } from "@/app/components/tools/business/table-importer";
import { CheckField, DownloadLink, Section, SelectField, Tabs, TextField, buttonClass, cardClass, hintClass, primaryClass, safeFilename, useFileResult } from "@/app/components/tools/business/controls";
import { applyOperation, buildRecipe, columnTypes, compareDatasets, dateFormats, makeDataset, operationSchema, operations, profile, recipes, resolveRecipeRules, rules, ruleSchema, validationFailures, type Dataset, type Operation, type OperationKind, type RecipeName, type Rule } from "@/src/components/tools/processors/tabular/cleaner";
import { encodeDelimited, delimiters } from "@/src/components/tools/processors/tabular/delimited";
import { transformTable, validatePattern } from "@/src/components/tools/processors/tabular/browser";
import { metadata } from "./content";

const tabs = [["table", "Worksheet"], ["clean", "Clean and transform"], ["validate", "Validation"], ["compare", "Compare"], ["history", "History"], ["export", "Export"]] as const;
const blankOperation: Operation = { kind: "dedupe", cols: [], ids: [], input: "", output: "" };
const blankRule: Rule = { col: 0, kind: "Required", input: "", output: "" };
const presetSchema = z.object({ operation: operationSchema, rules: z.array(ruleSchema).max(12) });
type Applied = { operation: Operation; changed: number; failed: number };
type Failure = ReturnType<typeof validationFailures>[number];
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const regions = [["International", "International (+ country code)"], ["IN", "India"], ["US/CA", "US / Canada"]] as const;
const formats = dateFormats.map((format) => [format, format] as const);
const colChoices = (data: Dataset) => data.headers.map((header, index) => [String(index), header] as const);

function SheetOptions({ input, sheet, header, onChange }: { input: ImportedTable; sheet: number; header: number; onChange: (sheet: number, header: number) => void }) {
  const selected = input.sheets[sheet];
  return <div className="grid gap-3 sm:grid-cols-2">
    <SelectField label="Worksheet" value={String(sheet)} choices={input.sheets.map(({ name }, index) => [String(index), name])} onChange={(value) => onChange(Number(value), 0)} />
    <SelectField label="Header row" value={String(header)} choices={[["-1", "No header row"], ...selected.rows.slice(0, 100).map((row, index) => [String(index), `Row ${index + 1} · ${row.slice(0, 3).join(" | ").slice(0, 75)}`] as const)]} onChange={(value) => onChange(sheet, Number(value))} />
    {Boolean(selected.uneven) && <p className={hintClass}>{selected.uneven} records have a different field count. Missing cells are padded with blanks.</p>}
  </div>;
}

function OperationFields({ operation, onChange }: { operation: Operation; onChange: (operation: Operation) => void }) {
  const { kind, input, output } = operation;
  const labels: Partial<Record<OperationKind, readonly [string?, string?]>> = {
    replace: ["Find text", "Replace with"], fill: [undefined, "Fill with"], rename: [undefined, "New column name"],
    move: ["New column position (starting at 1)"], split: ["Split delimiter"], combine: ["Join separator", "New column name"],
    prefix: ["Prefix"], suffix: ["Suffix"], sequence: ["Starting number", "New column name"],
  };
  return <div className="grid gap-3 sm:grid-cols-2">
    <SelectField label="Operation" value={kind} choices={Object.entries(operations) as [OperationKind, string][]}
      onChange={(kind) => onChange({ ...operation, kind, input: kind === "date" ? dateFormats[0] : kind === "convert" ? "Text" : "", output: kind === "convert" ? "International" : "" })} />
    {kind === "dedupe" && <SelectField label="Duplicate occurrence" value={input || "first"} choices={[["first", "Keep first"], ["last", "Keep last"]]} onChange={(input) => onChange({ ...operation, input })} />}
    {kind === "date" && <SelectField label="Source date format" value={input} choices={formats} onChange={(input) => onChange({ ...operation, input })} />}
    {kind === "decimal" && <SelectField label="Source decimal separator" value={input || "."} choices={[[".", "Period"], [",", "Comma"]]} onChange={(input) => onChange({ ...operation, input })} />}
    {kind === "convert" && <SelectField label="Convert to" value={input} choices={columnTypes.filter((type) => type !== "Unknown").map((type) => [type, type])} onChange={(input) => onChange({ ...operation, input })} />}
    {kind === "convert" && input === "Phone number" && <SelectField label="Phone region" value={output} choices={regions} onChange={(output) => onChange({ ...operation, output })} />}
    {labels[kind]?.[0] && <TextField label={labels[kind][0]} value={input} max={240} onChange={(input) => onChange({ ...operation, input })} />}
    {labels[kind]?.[1] && <TextField label={labels[kind][1]} value={output} max={240} onChange={(output) => onChange({ ...operation, output })} />}
  </div>;
}

function Validation({ data, ruleset, failures: current, onRules, onResults }: { data: Dataset; ruleset: Rule[]; failures: Failure[]; onRules: (rules: Rule[]) => void; onResults: (failures: Failure[]) => void }) {
  const [rule, setRule] = useState(blankRule);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const job = useRef<AbortController>(null);
  useEffect(() => () => job.current?.abort(), []);
  async function run() {
    const controller = new AbortController();
    job.current = controller;
    setBusy(true); setMessage("");
    const tracking = beginToolOperation("validate");
    try {
      const failures: Failure[] = [];
      for (const item of ruleset) {
        if (item.col >= data.headers.length) continue;
        const matches = item.kind === "Custom expression" ? await validatePattern(item.input, data.rows.map(({ cells }) => cells[item.col]), controller.signal) : undefined;
        failures.push(...validationFailures(data, item, matches));
      }
      if (controller.signal.aborted) return;
      onResults(failures);
      tracking.complete();
      setMessage(`${failures.length} rule failures across ${new Set(failures.map(({ id, column }) => `${id}:${column}`)).size} cells.`);
    } catch (error) {
      if (!controller.signal.aborted) {
        tracking.error();
        setMessage((error as Error).message);
      }
    }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }
  const range = rule.kind === "Number range" || rule.kind === "Text length";
  return <div className={cardClass}>
    <div className="grid gap-3 sm:grid-cols-2">
      <SelectField label="Validation column" value={String(rule.col)} choices={colChoices(data)} onChange={(col) => setRule({ ...rule, col: Number(col) })} />
      <SelectField label="Validation rule" value={rule.kind} choices={rules.map((kind) => [kind, kind])} onChange={(kind) => setRule({ ...rule, kind, input: kind === "Date format" ? dateFormats[0] : kind === "Phone format" ? "International" : "", output: "" })} />
      {rule.kind === "Date format" && <SelectField label="Expected date format" value={rule.input} choices={formats} onChange={(input) => setRule({ ...rule, input })} />}
      {rule.kind === "Phone format" && <SelectField label="Phone region" value={rule.input} choices={regions} onChange={(input) => setRule({ ...rule, input })} />}
      {(range || rule.kind === "Allowed values" || rule.kind === "Custom expression") && <TextField label={range ? "Minimum" : rule.kind === "Allowed values" ? "Allowed values separated by |" : "Regular expression"} max={120} value={rule.input} onChange={(input) => setRule({ ...rule, input })} />}
      {range && <TextField label="Maximum" max={120} value={rule.output} onChange={(output) => setRule({ ...rule, output })} />}
    </div>
    <button className={buttonClass} type="button" disabled={busy || ruleset.length === 12} onClick={() => { onRules([...ruleset, rule]); onResults([]); setMessage(""); }}>Add validation rule</button>
    <ul className="grid gap-2">{ruleset.map((item, index) => <li key={index} className="flex items-center justify-between gap-2 text-sm">
      <span>{data.headers[item.col] ?? "Unavailable column"} · {item.kind}{item.input && ` · ${item.input}`}{item.output && ` – ${item.output}`}</span>
      <button className={buttonClass} type="button" disabled={busy} onClick={() => { onRules(ruleset.filter((_, i) => i !== index)); onResults([]); setMessage(""); }}>Remove rule {index + 1}</button>
    </li>)}</ul>
    <button className={primaryClass} type="button" disabled={busy || !ruleset.length} onClick={() => void run()}>{busy ? "Checking…" : "Run validation"}</button>
    <p className={hintClass}>Email checks validate address syntax only and do not confirm that a mailbox exists. Phone checks validate the selected format and do not confirm that a number is active. Find highlighted cells on the Worksheet tab or download the cleaning report.</p>
    <p className={hintClass} role="status">{message}</p>
    {current.length > 0 && <RowSummary data={data} failures={current} />}
  </div>;
}

function RowSummary({ data, failures }: { data: Dataset; failures: Failure[] }) {
  const rows = useMemo(() => {
    const grouped = new Map<number, Map<string, string[]>>();
    for (const { id, column, rule } of failures) {
      const row = grouped.get(id) ?? new Map<string, string[]>();
      const name = data.headers[column] ?? `Column ${column + 1}`;
      row.set(name, [...(row.get(name) ?? []), rule]);
      grouped.set(id, row);
    }
    return [...grouped].sort(([a], [b]) => a - b).map(([id, columns]) => ({
      id, cells: [String([...columns.values()].reduce((sum, list) => sum + list.length, 0)), [...columns].map(([name, list]) => `${name}: ${list.join(", ")}`).join("\n")],
    }));
  }, [data, failures]);
  return <div className="grid gap-2">
    <h3 className="text-sm font-semibold">Rows with validation errors ({rows.length.toLocaleString("en-US")})</h3>
    <DataTable label="Rows with validation errors" headers={["Failures", "Columns and rules"]} rows={rows} />
  </div>;
}

function Recipes({ data, disabled, busy, onPreview }: { data: Dataset; disabled: boolean; busy: boolean; onPreview: (name: RecipeName, queue: Operation[], rules: ReturnType<typeof buildRecipe>["rules"]) => void }) {
  const [name, setName] = useState<RecipeName>("Customer contact cleanup");
  const [error, setError] = useState("");
  return <Section title="Cleaning recipes">
    <p className={hintClass}>Recipes queue common operations for the columns detected in this worksheet and add matching validation rules. Review the preview before applying. Each operation becomes a separate history step you can undo.</p>
    <SelectField label="Recipe" value={name} choices={(Object.keys(recipes) as RecipeName[]).map((key) => [key, key])} onChange={(value) => { setName(value); setError(""); }} />
    <p className={hintClass}>{recipes[name]}</p>
    <button className={buttonClass} type="button" disabled={disabled || busy} onClick={() => {
      try { setError(""); const built = buildRecipe(name, data); onPreview(name, built.operations, built.rules); }
      catch (cause) { setError((cause as Error).message); }
    }}>{busy ? "Preparing preview…" : "Preview recipe"}</button>
    {error && <p role="alert" className={hintClass}>{error}</p>}
  </Section>;
}

function Compare({ data }: { data: Dataset }) {
  const [input, setInput] = useState<ImportedTable>();
  const [selection, setSelection] = useState({ sheet: 0, header: 0 });
  const [keys, setKeys] = useState<[string, string][]>([["0", "0"]]);
  const [comparison, setComparison] = useState<ReturnType<typeof compareDatasets>>();
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const output = useFileResult();
  const b = useMemo(() => input && makeDataset(input.sheets[selection.sheet].rows, selection.header), [input, selection]);
  function reset() { setComparison(undefined); output.clear(); setError(""); }
  return <div className={cardClass}>
    <h2 className="font-semibold">Second dataset</h2>
    <TableImporter label="Choose comparison file" onImport={(value) => { setInput(value); setSelection({ sheet: 0, header: 0 }); reset(); }} />
    {input && b && <>
      <SheetOptions input={input} {...selection} onChange={(sheet, header) => { setSelection({ sheet, header }); reset(); }} />
      <p className={hintClass}>Match columns in order. Only shared non-key headers are checked for changed values.</p>
      {keys.map(([left, right], index) => <div className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]" key={index}>
        <SelectField label={`Dataset A key ${index + 1}`} value={left} choices={colChoices(data)} onChange={(value) => { setKeys(keys.map((pair, i) => i === index ? [value, right] : pair)); reset(); }} />
        <SelectField label={`Dataset B key ${index + 1}`} value={right} choices={colChoices(b)} onChange={(value) => { setKeys(keys.map((pair, i) => i === index ? [left, value] : pair)); reset(); }} />
        <button className={buttonClass} type="button" disabled={keys.length === 1} onClick={() => { setKeys(keys.filter((_, i) => i !== index)); reset(); }}>Remove key {index + 1}</button>
      </div>)}
      <div className="flex flex-wrap gap-2">
        <button className={buttonClass} type="button" disabled={keys.length >= Math.min(8, data.headers.length, b.headers.length)} onClick={() => { setKeys([...keys, ["0", "0"]]); reset(); }}>Add matching column</button>
        <button className={primaryClass} type="button" onClick={() => {
          reset();
          const left = keys.map(([value]) => Number(value)), right = keys.map(([, value]) => Number(value));
          if (new Set(left).size !== keys.length || new Set(right).size !== keys.length || left.some((col) => col >= data.headers.length) || right.some((col) => col >= b.headers.length)) {
            setError("Choose distinct existing key columns on both worksheets."); return;
          }
          setComparison(compareDatasets(data, b, left, right));
        }}>Compare datasets</button>
      </div>
    </>}
    {error && <p role="alert">{error}</p>}
    {comparison && <>
      <p className={hintClass} role="status">{comparison.length} key groups. {comparison.filter(({ status }) => status === "Changed").length} changed.</p>
      <SelectField label="Comparison status" value={filter} choices={[["", "All statuses"], ...Array.from(new Set(comparison.map(({ status }) => status)), (status) => [status, status] as const)]} onChange={setFilter} />
      <DataTable label="Comparison results" headers={["Key values", "Status", "A rows", "B rows", "Changed fields"]}
        rows={comparison.flatMap((row, index) => !filter || row.status === filter ? [{ id: index + 1, cells: comparisonCells(row) }] : [])} />
      <button className={buttonClass} type="button" onClick={() => output.ready(new Blob([encodeDelimited([
        ["Key values", "Status", "A rows", "B rows", "Changed fields"], ...comparison.map(comparisonCells),
      ])], { type: "text/csv;charset=utf-8" }), "dataset-comparison.csv")}>Prepare comparison CSV</button>
      <DownloadLink result={output.result} />
    </>}
  </div>;
}

function comparisonCells(row: ReturnType<typeof compareDatasets>[number]) {
  return [row.key, row.status, row.aRows, row.bRows, row.changes.map(({ column, before, after }) => `${column}: ${before} → ${after}`).join("\n")];
}

export default function CleanerPage() {
  const [input, setInput] = useState<ImportedTable>();
  const [selection, setSelection] = useState({ sheet: 0, header: 0 });
  const [data, setData] = useState<Dataset>();
  const [tab, setTab] = useState<typeof tabs[number][0]>("table");
  const [query, setQuery] = useState("");
  const [filterColumn, setFilterColumn] = useState("");
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<{ col: number; direction: number }>();
  const [operation, setOperation] = useState(blankOperation);
  const [selectedRows, setSelectedRows] = useState(new Set<number>());
  const [ruleset, setRuleset] = useState<Rule[]>([]);
  const [failures, setFailures] = useState<Failure[]>([]);
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [steps, setSteps] = useState<Applied[]>([]);
  const [cursor, setCursor] = useState(0);
  const [preview, setPreview] = useState<ReturnType<typeof applyOperation>>();
  const [recipe, setRecipe] = useState<{ name: RecipeName; queue: Operation[]; rules: ReturnType<typeof buildRecipe>["rules"]; result: Awaited<ReturnType<typeof transformTable>> }>();
  const [workBusy, setWorkBusy] = useState(false);
  const pendingWork = useRef<AbortController>(null);
  useEffect(() => () => pendingWork.current?.abort(), []);
  const [scope, setScope] = useState("all");
  const [format, setFormat] = useState("xlsx");
  const [delimiter, setDelimiter] = useState<keyof typeof delimiters>("comma");
  const [filename, setFilename] = useState("cleaned-data");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const output = useFileResult();
  const original = useMemo(() => input && makeDataset(input.sheets[selection.sheet].rows, selection.header), [input, selection]);
  const summary = useMemo(() => data && profile(data), [data]);
  const originalSummary = useMemo(() => original && profile(original), [original]);
  const invalid = useMemo(() => new Set(failures.map(({ id, column }) => `${id}:${column}`)), [failures]);
  const filtered = useMemo(() => {
    if (!data) return [];
    const search = query.trim().toLowerCase(), needle = filter.toLowerCase();
    const rows = data.rows.filter(({ cells }) => (!search || cells.some((value) => value.toLowerCase().includes(search))) &&
      (!needle || (filterColumn ? cells[Number(filterColumn)]?.toLowerCase().includes(needle) : cells.some((value) => value.toLowerCase().includes(needle)))));
    if (sort) rows.sort((a, b) => sort.direction * collator.compare(a.cells[sort.col] ?? "", b.cells[sort.col] ?? ""));
    return rows;
  }, [data, query, filter, filterColumn, sort]);

  function cancelWork() {
    pendingWork.current?.abort();
    pendingWork.current = null;
    setWorkBusy(false);
  }
  function changed(next: Dataset) {
    cancelWork(); setData(next); setFailures([]); setSelectedRows(new Set()); setPreview(undefined); setRecipe(undefined); output.clear();
  }
  function load(source: ImportedTable, sheet = 0, header = 0) {
    setInput(source); setSelection({ sheet, header }); changed(makeDataset(source.sheets[sheet].rows, header));
    setSteps([]); setCursor(0); setSort(undefined); setQuery(""); setFilter(""); setFilterColumn(""); setOverrides({}); setOperation(blankOperation); setRuleset([]);
    setFilename(source.name.replace(/\.[^.]+$/, "") + "-cleaned"); setNotice("");
  }
  async function runWork(base: Dataset, queue: Operation[], complete: (result: Awaited<ReturnType<typeof transformTable>>) => void) {
    cancelWork();
    const job = new AbortController();
    pendingWork.current = job;
    setWorkBusy(true); setNotice("");
    const tracking = beginToolOperation("clean");
    try {
      const result = await transformTable(base, queue, job.signal);
      if (!job.signal.aborted) {
        complete(result);
        tracking.complete();
      }
    } catch (error) {
      if (!job.signal.aborted) {
        tracking.error();
        setPreview(undefined); setNotice((error as Error).message);
      }
    } finally {
      if (pendingWork.current === job) cancelWork();
    }
  }
  function replay(position: number, reset = false) {
    if (!original) return;
    void runWork(original, steps.slice(0, position).map(({ operation }) => operation), (result) => {
      changed(result.data); setCursor(position); setOperation(blankOperation); setRuleset([]); setOverrides({}); setSort(undefined); setFilterColumn("");
      if (reset) setSteps([]);
    });
  }
  function updateOperation(next: Operation) { cancelWork(); setOperation(next); setPreview(undefined); setRecipe(undefined); setNotice(""); }
  async function prepare() {
    if (!data || busy) return;
    output.clear(); setBusy(true); setNotice("");
    const tracking = beginToolOperation("export", analyticsFileFormat(format === "report" ? "json" : format));
    try {
      const rows = scope === "filtered" ? filtered : scope === "selection" ? data.rows.filter(({ id }) => selectedRows.has(id)) : data.rows;
      const matrix = [data.headers, ...rows.map(({ cells }) => cells)];
      let blob: Blob;
      if (format === "xlsx") blob = await (await import("@/src/components/tools/processors/tabular/xlsx")).writeXlsx(matrix);
      else if (format === "json") blob = new Blob([JSON.stringify(rows.map(({ cells }) => Object.fromEntries(data.headers.map((header, index) => [header, cells[index]]))), null, 2)], { type: "application/json" });
      else if (format === "report") blob = new Blob([JSON.stringify({
        original: originalSummary, current: summary, operations: steps.slice(0, cursor), validationFailures: failures, columnOverrides: overrides,
      }, null, 2)], { type: "application/json" });
      else blob = new Blob([encodeDelimited(matrix, format === "tsv" ? "\t" : delimiters[delimiter])], { type: "text/plain;charset=utf-8" });
      output.ready(blob, safeFilename(filename + (format === "report" ? "-report" : ""), format === "report" ? "json" : format));
      tracking.complete();
    } catch (error) {
      tracking.error();
      setNotice((error as Error).message);
    }
    finally { setBusy(false); }
  }

  return <ToolPageLayout tool={metadata} workspaceContent={<div className="grid min-w-0 gap-5">
    <section className={cardClass} aria-label="Open worksheet">
      <TableImporter label="Choose spreadsheet" onImport={(source) => { load(source); setTab("table"); }}
        sample={!input ? { label: "Load sample inventory CSV", name: "sample-inventory.csv", csv: sampleInventoryCsv } : undefined} />
      {input && <>
        <p className={hintClass}>{input.name} · {Math.ceil(input.bytes / 1024).toLocaleString("en-US")} KiB</p>
        {input.name === "sample-inventory.csv" && <p className={hintClass}>Practice with SKU 00123, which appears twice with different prices. In Clean and transform, preview Remove duplicate rows using the SKU column and keep the first row. The result has two products.</p>}
        <SheetOptions input={input} {...selection} onChange={(sheet, header) => load(input, sheet, header)} />
      </>}
    </section>
    {data && summary && <>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {Object.entries({ Rows: summary.rows, Columns: summary.columns, Duplicates: summary.duplicates, Missing: summary.missing, "Blank rows": summary.blankRows, "Empty columns": summary.emptyColumns, "Invalid cells": invalid.size }).map(([label, count]) => <div key={label} className="rounded-xl border bg-card p-3">
          <dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-xl font-semibold">{count.toLocaleString("en-US")}</dd>
        </div>)}
      </dl>
      <Tabs label="Data workspace" tabs={tabs} value={tab} onChange={setTab} />
      {tab === "table" && <>
        <div className={cardClass}>
          <div className="grid gap-3 sm:grid-cols-3">
            <TextField label="Search all cells" value={query} onChange={(value) => { setQuery(value); output.clear(); }} />
            <SelectField label="Filter column" value={filterColumn} choices={[["", "Any column"], ...colChoices(data)]} onChange={(value) => { setFilterColumn(value); output.clear(); }} />
            <TextField label="Filter contains" value={filter} onChange={(value) => { setFilter(value); output.clear(); }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className={hintClass}>{filtered.length} visible · {selectedRows.size} selected · {operation.cols.length} columns selected{sort && ` · Sorted by ${data.headers[sort.col]} (${sort.direction > 0 ? "ascending" : "descending"})`}</p>
            <button type="button" className={buttonClass} disabled={!filtered.length} onClick={() => { cancelWork(); setSelectedRows(new Set([...selectedRows, ...filtered.map(({ id }) => id)])); output.clear(); setPreview(undefined); }}>Select visible rows</button>
            <button type="button" className={buttonClass} disabled={!selectedRows.size} onClick={() => { cancelWork(); setSelectedRows(new Set()); output.clear(); setPreview(undefined); }}>Clear selection</button>
          </div>
          <DataTable label="Worksheet records" headers={data.headers} rows={filtered} selectableColumns selectableRows columns={operation.cols} selectedRows={selectedRows} invalid={invalid}
            onColumn={(index, checked) => updateOperation({ ...operation, cols: checked ? [...operation.cols, index] : operation.cols.filter((col) => col !== index) })}
            onRow={(id, checked) => { cancelWork(); const next = new Set(selectedRows); if (checked) next.add(id); else next.delete(id); setSelectedRows(next); setPreview(undefined); output.clear(); }}
            onSort={(col) => { setSort({ col, direction: sort?.col === col ? -sort.direction : 1 }); output.clear(); }} />
        </div>
        <Section title="Column profiles">
          <p className={hintClass}>Overrides annotate the profile. Use Convert selected column types to change values.</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{summary.summaries.map(({ name, type, missing }, index) => <SelectField key={index}
            label={`${name} · ${missing} missing`} value={overrides[index] ?? ""} choices={[["", `Inferred · ${type}`], ...columnTypes.map((value) => [value, value] as const)]}
            onChange={(value) => { setOverrides({ ...overrides, [index]: value }); output.clear(); }} />)}</div>
        </Section>
      </>}
      {tab === "clean" && <div className={cardClass}>
        <OperationFields operation={operation} onChange={updateOperation} />
        <div className="flex flex-wrap gap-x-4">
          {data.headers.map((header, index) => <CheckField key={index} label={header} checked={operation.cols.includes(index)} onChange={(checked) => updateOperation({ ...operation, cols: checked ? [...operation.cols, index] : operation.cols.filter((col) => col !== index) })} />)}
        </div>
        <p className={hintClass}>{selectedRows.size} rows selected. Duplicate removal compares entire rows when no columns are selected.</p>
        <button className={buttonClass} type="button" disabled={cursor >= 20 || workBusy} onClick={() => {
          void runWork(data, [{ ...operation, ids: [...selectedRows] }], setPreview);
        }}>{workBusy ? "Preparing preview…" : "Preview changes"}</button>
        {cursor >= 20 && <p className={hintClass}>History is full. Export and reopen the cleaned worksheet to start a new history.</p>}
        {preview && <>
          <p role="status" className={hintClass}>{preview.changed} affected rows · {preview.failed} failed conversions retained · {data.rows.length} → {preview.data.rows.length} rows · {data.headers.length} → {preview.data.headers.length} columns</p>
          <DataTable label="Before changes" headers={data.headers} rows={data.rows.slice(0, 5)} />
          <DataTable label="After changes" headers={preview.data.headers} rows={preview.data.rows.slice(0, 5)} />
          <button className={primaryClass} type="button" onClick={() => {
            const next = { ...operation, ids: operation.kind === "removeRows" ? [...selectedRows] : [] };
            setSteps([...steps.slice(0, cursor), { operation: next, changed: preview.changed, failed: preview.failed }]);
            if (preview.data.headers !== data.headers) {
              setRuleset([]); setOverrides({}); setFilterColumn(""); setSort(undefined); setOperation(blankOperation);
            }
            changed(preview.data); setCursor(cursor + 1); setNotice("Changes applied.");
          }}>Apply previewed changes</button>
        </>}
        <Recipes data={data} busy={workBusy} disabled={cursor >= 20} onPreview={(name, queue, recipeRules) => {
          setPreview(undefined);
          if (cursor + queue.length > 20) { setNotice("This recipe needs more history steps than remain. Export and reopen the worksheet first."); return; }
          void runWork(data, queue, (result) => setRecipe({ name, queue, rules: recipeRules, result }));
        }} />
        {recipe && <div className="grid gap-3 rounded-xl border border-border p-3">
          <p role="status" className={hintClass}>{recipe.name}: {recipe.queue.length} operations · {data.rows.length} → {recipe.result.data.rows.length} rows · {data.headers.length} → {recipe.result.data.headers.length} columns · {resolveRecipeRules(recipe.rules, recipe.result.data.headers).length} validation rules</p>
          <ol className="list-inside list-decimal text-sm">{recipe.queue.map((entry, index) => <li key={index}>{operations[entry.kind]}{entry.cols.length ? ` · ${entry.cols.length === data.headers.length ? "all columns" : entry.cols.map((col) => data.headers[col]).join(", ")}` : ""} · {recipe.result.steps[index]?.changed ?? 0} affected</li>)}</ol>
          <DataTable label="Before recipe" headers={data.headers} rows={data.rows.slice(0, 5)} />
          <DataTable label="After recipe" headers={recipe.result.data.headers} rows={recipe.result.data.rows.slice(0, 5)} />
          <div className="flex flex-wrap gap-2">
            <button className={primaryClass} type="button" onClick={() => {
              const applied = recipe.queue.map((entry, index) => ({ operation: entry, changed: recipe.result.steps[index]?.changed ?? 0, failed: recipe.result.steps[index]?.failed ?? 0 }));
              const nextRules = resolveRecipeRules(recipe.rules, recipe.result.data.headers);
              setSteps([...steps.slice(0, cursor), ...applied]);
              setOverrides({}); setFilterColumn(""); setSort(undefined); setOperation(blankOperation);
              changed(recipe.result.data); setCursor(cursor + applied.length); setRuleset(nextRules);
              setNotice(`Recipe applied. ${nextRules.length} validation rules were added. Run them on the Validation tab.`);
            }}>Apply recipe</button>
            <button className={buttonClass} type="button" onClick={() => setRecipe(undefined)}>Discard preview</button>
          </div>
        </div>}
        <LocalPresets title="Cleaning preset" storageKey="iusedaily.cleaner-presets.v1" schema={presetSchema}
          value={{ operation: { ...operation, ids: [] }, rules: ruleset }} onLoad={(value) => { updateOperation({ ...value.operation, ids: [] }); setRuleset(value.rules); setFailures([]); }}
          note="Save operation settings and rules here by choice. Imported records and selected row IDs stay out of presets." />
      </div>}
      {tab === "validate" && <Validation key={`${input?.name}-${selection.sheet}-${selection.header}-${cursor}`} data={data} ruleset={ruleset} failures={failures} onRules={setRuleset} onResults={(value) => { setFailures(value); output.clear(); }} />}
      {tab === "compare" && <Compare data={data} />}
      {tab === "history" && <section className={cardClass} aria-label="Operation history">
        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} type="button" disabled={!cursor || workBusy} onClick={() => replay(cursor - 1)}>Undo</button>
          <button className={buttonClass} type="button" disabled={cursor >= steps.length || workBusy} onClick={() => replay(cursor + 1)}>Redo</button>
          <button className={buttonClass} type="button" disabled={!steps.length || workBusy} onClick={() => replay(0, true)}>Reset to original worksheet</button>
        </div>
        <p className={hintClass}>{originalSummary?.rows} → {summary.rows} rows · {originalSummary?.columns} → {summary.columns} columns · {originalSummary?.missing} → {summary.missing} missing cells.</p>
        <ol className="list-inside list-decimal text-sm">{steps.map((entry, index) => <li key={index}>{operations[entry.operation.kind]} · {entry.changed} affected · {entry.failed} retained after conversion{index >= cursor && " · Undone"}</li>)}</ol>
      </section>}
      {tab === "export" && <section className={cardClass} aria-label="Worksheet export">
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="File format" value={format} choices={[["xlsx", "XLSX spreadsheet"], ["csv", "CSV"], ["tsv", "TSV"], ["json", "JSON"], ["report", "Cleaning report (JSON)"]]} onChange={(value) => { setFormat(value); output.clear(); }} />
          {format !== "report" && <SelectField label="Record scope" value={scope} choices={[["all", "All cleaned records"], ["filtered", "Filtered records"], ["selection", "Selected records"]]} onChange={(value) => { setScope(value); output.clear(); }} />}
          {format === "csv" && <SelectField label="Export delimiter" value={delimiter} choices={[["comma", "Comma"], ["tab", "Tab"], ["semicolon", "Semicolon"], ["pipe", "Pipe"]]} onChange={(value) => { setDelimiter(value); output.clear(); }} />}
          <TextField label="Output filename" value={filename} onChange={(value) => { setFilename(value); output.clear(); }} />
        </div>
        <p className={hintClass}>Exports contain the current worksheet. CSV and TSV use plain text with formula protection. Select XLSX to preserve leading zeros as text in spreadsheet software.</p>
        <div className="flex flex-wrap gap-2"><button className={buttonClass} type="button" disabled={busy || workBusy} onClick={() => void prepare()}>{busy ? "Preparing export…" : "Prepare export"}</button><DownloadLink result={output.result} /></div>
      </section>}
    </>}
    {notice && <p role="status" className={hintClass}>{notice}</p>}
  </div>} />;
}
