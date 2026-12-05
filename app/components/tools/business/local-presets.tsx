"use client";

import { useState, type ReactNode } from "react";
import { z } from "zod";
import { buttonClass, DownloadLink, hintClass, Section, SelectField, TextField, useFileResult } from "./controls";

function Frame({ plain, title, children }: { plain?: boolean; title: string; children: ReactNode }) {
  return plain
    ? <section className="grid gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0"><h3 className="text-sm font-semibold">{title}</h3>{children}</section>
    : <Section title={title}>{children}</Section>;
}

export function LocalPresets<T>({ title, storageKey, value, schema, onLoad, note, plain }: {
  title: string; storageKey: string; value: T; schema: z.ZodType<T>; onLoad: (value: T) => void; note: string; plain?: boolean;
}) {
  const packageSchema = z.object({
    version: z.literal(1),
    entries: z.array(z.object({ name: z.string().min(1).max(64), value: schema })).max(20),
  }).refine(({ entries }) => new Set(entries.map(({ name }) => name.toLowerCase())).size === entries.length);
  type Entry = { name: string; value: T };
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [initialized, setInitialized] = useState(false);
  const output = useFileResult();

  function report(action: () => void) {
    try { setNotice(""); action(); }
    catch (error) { setNotice(error instanceof z.ZodError ? "The file or settings do not match this versioned format." : error instanceof Error ? error.message : "Local storage could not be accessed."); }
  }
  function persist(updated: Entry[], next: string, status: string) {
    const payload = packageSchema.parse({ version: 1, entries: updated });
    const string = JSON.stringify(payload);
    if (string.length > 2 * 1024 ** 2) throw new Error("The saved collection exceeds the 2 MiB limit. Delete an entry or use smaller images.");
    localStorage.setItem(storageKey, string);
    setEntries(updated);
    setSelected(next);
    setNotice(status);
    output.clear();
  }
  function newName() {
    const next = name.trim();
    if (!next || entries.some((entry) => entry.name.toLowerCase() === next.toLowerCase())) throw new Error("Enter a new, unique name.");
    return next;
  }
  const entry = entries.find((item) => item.name === selected);

  return <Frame plain={plain} title={title}>
    <p className={hintClass}>{note}</p>
    {initialized ? <>
      <TextField label={`${title} name`} value={name} onChange={setName} max={64} />
      <button className={buttonClass} type="button" onClick={() => report(() => {
        const next = newName();
        persist([...entries, { name: next, value: schema.parse(value) }], next, "Saved on this device.");
      })}>Save current {title.toLowerCase()}</button>
      <SelectField label={`Saved ${title.toLowerCase()}`} value={selected} choices={[["", "Choose saved entry"], ...entries.map(({ name }) => [name, name] as const)]} onChange={setSelected} />
      {entry && <div className="flex flex-wrap gap-2">
        <button className={buttonClass} type="button" onClick={() => onLoad(entry.value)}>Load</button>
        <button className={buttonClass} type="button" onClick={() => report(() => {
          const next = newName();
          persist(entries.map((item) => item === entry ? { ...item, name: next } : item), next, "Renamed.");
        })}>Rename</button>
        <button className={buttonClass} type="button" onClick={() => report(() => {
          const next = newName();
          persist([...entries, { ...entry, name: next }], next, "Duplicated.");
        })}>Duplicate</button>
        <button className={buttonClass} type="button" onClick={() => report(() => persist(entries.filter((item) => item !== entry), "", "Deleted."))}>Delete</button>
      </div>}
      <label className="grid gap-1 text-sm font-medium">Import {title.toLowerCase()} JSON
        <input type="file" accept=".json,application/json" className="w-full min-w-0 text-sm" onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (file.size > 2 * 1024 ** 2) { setNotice("Use a JSON file up to 2 MiB."); return; }
          try {
            const parsed = JSON.parse(await file.text());
            report(() => {
              const imported = packageSchema.parse(parsed).entries;
              persist([...entries, ...imported], imported[0]?.name ?? "", "Imported and saved.");
            });
          } catch {
            setNotice("This file is not valid JSON.");
          }
        }} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className={buttonClass} type="button" disabled={!entries.length} onClick={() => output.ready(new Blob([
          JSON.stringify(packageSchema.parse({ version: 1, entries }), null, 2),
        ], { type: "application/json" }), `iusedaily-${storageKey}.json`)}>Prepare saved settings JSON</button>
        <DownloadLink result={output.result} label="Download saved settings" />
      </div>
    </> : <button className={buttonClass} type="button" onClick={() => report(() => {
      const stored = localStorage.getItem(storageKey);
      if (stored) setEntries(packageSchema.parse(JSON.parse(stored)).entries);
      setInitialized(true);
    })}>Open {title.toLowerCase()} storage</button>}
    {notice && <p role="status" className={hintClass}>{notice}</p>}
  </Frame>;
}
