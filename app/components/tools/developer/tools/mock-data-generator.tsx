"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { Dices, Plus, Trash2 } from "lucide-react";
import { jsonToCsv } from "@/src/components/tools/processors/developer/csv-json";
import { fromJs } from "@/src/components/tools/processors/developer/json";
import { generateMockData, mockFieldTypes, mockLimits, toSqlInserts, type MockField, type MockFieldType } from "@/src/components/tools/processors/developer/mock-data";
import { CodeEditor, CopyButton, DownloadButton, EditorPanel, Notice, ResetButton, Segmented, StatList, fieldClass, smallButton, useDebounced } from "../ui";

const typeLabels: Record<MockFieldType, string> = {
  sequence: "Sequence number", uuid: "UUID (v4 format)", firstName: "First name", lastName: "Last name", fullName: "Full name",
  username: "Username", email: "Email (example domains)", product: "Product name", price: "Price", integer: "Integer", decimal: "Decimal",
  boolean: "Boolean", date: "Date (2024–2026)", datetime: "Date-time (UTC)", text: "Lorem ipsum text", pick: "Pick from list", constant: "Constant value",
};
const ranged: MockFieldType[] = ["integer", "decimal", "price", "sequence"];

const initialFields: MockField[] = [
  { id: "f1", name: "id", type: "sequence", min: 1 },
  { id: "f2", name: "name", type: "fullName" },
  { id: "f3", name: "email", type: "email" },
  { id: "f4", name: "plan", type: "pick", options: "free, pro, team" },
  { id: "f5", name: "active", type: "boolean" },
  { id: "f6", name: "created_at", type: "datetime" },
];

export default function MockDataGenerator() {
  const [fields, setFields] = useState(initialFields);
  const [nextId, setNextId] = useState(7);
  const [count, setCount] = useState(20);
  const [seed, setSeed] = useState(12345);
  const [format, setFormat] = useState<"json" | "csv" | "sql">("json");
  const [table, setTable] = useState("users");
  const settings = useDebounced({ fields, count, seed, format, table }, 250);

  const outputObservation = useMemo(() => measureToolResult(() => {
    try {
      const records = generateMockData(settings.fields, settings.count, settings.seed);
      let text: string;
      if (settings.format === "json") text = JSON.stringify(records, null, 2) + "\n";
      else if (settings.format === "csv") text = jsonToCsv(fromJs(records), { delimiter: ",", arrays: "json", flatten: false, header: true }).csv;
      else text = toSqlInserts(settings.table, records);
      return { text, records: records.length };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }), [settings]);
  const output = outputObservation.value;
  useToolResult("generate", outputObservation, Boolean(output.text) ? "complete" : "invalid_input");
  const update = (id: string, patch: Partial<MockField>) => setFields(fields.map((field) => (field.id === id ? { ...field, ...patch } : field)));
  const extension = format === "sql" ? "sql" : format;

  return (
    <div className="grid min-w-0 gap-5">
      <fieldset className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-sm font-semibold">Fields</legend>
          <div className="flex gap-1.5">
            <button type="button" className={smallButton} disabled={fields.length >= mockLimits.fields}
              onClick={() => { setFields([...fields, { id: `f${nextId}`, name: `field_${nextId}`, type: "text" }]); setNextId(nextId + 1); }}>
              <Plus aria-hidden="true" className="size-3.5" />Add field
            </button>
            <ResetButton label="Reset" onClick={() => setFields(initialFields)} />
          </div>
        </div>
        {fields.map((field, index) => (
          <div key={field.id} className="grid gap-2 rounded-xl border border-border p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto] sm:items-center">
            <input aria-label={`Field ${index + 1} name`} value={field.name} maxLength={64} onChange={(event) => update(field.id, { name: event.target.value })} className={`${fieldClass} font-mono`} />
            <select aria-label={`Field ${index + 1} type`} value={field.type} onChange={(event) => update(field.id, { type: event.target.value as MockFieldType })} className={fieldClass}>
              {mockFieldTypes.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
            </select>
            <div className="flex gap-1.5">
              {ranged.includes(field.type) && (
                <>
                  <input aria-label={`Field ${index + 1} minimum`} type="number" value={field.min ?? (field.type === "sequence" ? 1 : 0)} onChange={(event) => update(field.id, { min: Number(event.target.value) })} className={`${fieldClass} min-w-0 font-mono`} />
                  {field.type !== "sequence" && <input aria-label={`Field ${index + 1} maximum`} type="number" value={field.max ?? 1000} onChange={(event) => update(field.id, { max: Number(event.target.value) })} className={`${fieldClass} min-w-0 font-mono`} />}
                </>
              )}
              {(field.type === "pick" || field.type === "constant") && (
                <input aria-label={field.type === "pick" ? `Field ${index + 1} comma-separated options` : `Field ${index + 1} value`} value={field.options ?? ""} maxLength={500}
                  placeholder={field.type === "pick" ? "a, b, c" : "value"} onChange={(event) => update(field.id, { options: event.target.value })} className={`${fieldClass} min-w-0 flex-1`} />
              )}
            </div>
            <button type="button" className={smallButton} aria-label={`Remove field ${index + 1}`} disabled={fields.length <= 1} onClick={() => setFields(fields.filter(({ id }) => id !== field.id))}><Trash2 aria-hidden="true" className="size-3.5" /></button>
          </div>
        ))}
      </fieldset>

      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1 text-sm font-medium">Records (max {mockLimits.records.toLocaleString("en-US")})
          <input type="number" min={1} max={mockLimits.records} value={count} onChange={(event) => setCount(Math.min(mockLimits.records, Math.max(1, Number(event.target.value) || 1)))} className={`${fieldClass} w-32 font-mono`} />
        </label>
        <label className="grid gap-1 text-sm font-medium">Seed
          <div className="flex gap-1.5">
            <input type="number" value={seed} onChange={(event) => setSeed(Math.trunc(Number(event.target.value)) || 0)} className={`${fieldClass} w-36 font-mono`} />
            <button type="button" className={smallButton} onClick={() => setSeed(crypto.getRandomValues(new Uint32Array(1))[0])}><Dices aria-hidden="true" className="size-3.5" />New seed</button>
          </div>
        </label>
        <Segmented label="Format" value={format} onChange={setFormat} size="sm" options={[["json", "JSON"], ["csv", "CSV"], ["sql", "SQL INSERT"]]} />
        {format === "sql" && (
          <label className="grid gap-1 text-sm font-medium">Table name
            <input value={table} maxLength={64} onChange={(event) => setTable(event.target.value)} className={`${fieldClass} w-40 font-mono`} />
          </label>
        )}
      </div>

      {output.error && <Notice tone="error" role="alert">{output.error}</Notice>}
      {output.text !== undefined && (
        <>
          <StatList items={[["Records", output.records.toLocaleString("en-US")], ["Fields", fields.length], ["Size", `${new Blob([output.text]).size.toLocaleString("en-US")} bytes`], ["Seed", seed]]} />
          <EditorPanel title="Output" actions={<>
            <CopyButton text={output.text} />
            <DownloadButton text={output.text} filename={`mock-data.${extension}`} mime={format === "json" ? "application/json" : format === "csv" ? "text/csv" : "application/sql"} />
          </>} status="The same fields, count and seed always produce the same data.">
            <CodeEditor value={output.text} readOnly language={format === "json" ? "json" : format === "sql" ? "sql" : "text"} label="Generated data" height="h-[28rem]" />
          </EditorPanel>
        </>
      )}
      <Notice tone="info">All values are synthetic. Names are invented, emails use reserved example domains and nothing is based on real people. Seeded values are predictable, so never use them as passwords, tokens or real identifiers.</Notice>
    </div>
  );
}
