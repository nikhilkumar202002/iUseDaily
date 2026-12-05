"use client";

import { useRef, useState } from "react";
import type { StudioConfig } from "@/src/components/tools/processors/image/product-studio/settings";
import type { SavedPreset } from "@/src/components/tools/processors/image/product-studio/preset-store";
import { Choice, TextField, button } from "./settings-panel";

type PresetLibrary = typeof import("@/src/components/tools/processors/image/product-studio/preset-store");

export function SavedStudioPresets({ config, onLoad, onExport }: {
  config: StudioConfig; onLoad: (config: StudioConfig) => void; onExport: (text: string, name: string) => void;
}) {
  const [presets, setPresets] = useState<SavedPreset[]>([]);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const initialized = useRef(false);
  const working = useRef(false);

  async function perform(action: (library: PresetLibrary) => Promise<void> | void) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setMessage("");
    try {
      const library = await import("@/src/components/tools/processors/image/product-studio/preset-store");
      await action(library);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not access local presets.");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  function update(next: SavedPreset[], current: string, library: PresetLibrary) {
    library.storePresets(next);
    setPresets(next);
    setSelected(current);
  }

  const current = presets.find((preset) => preset.name === selected);
  const available = (next: string) => next && !presets.some((preset) => preset.name.toLowerCase() === next.toLowerCase());
  return (
    <details className="rounded-xl border border-border p-3" onToggle={(event) => {
      if (!event.currentTarget.open || initialized.current) return;
      initialized.current = true;
      void perform((library) => setPresets(library.loadPresets()));
    }}>
      <summary className="cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">Saved presets</summary>
      <fieldset disabled={busy} className="mt-3 min-w-0 space-y-3">
        <TextField label="Preset name" value={name} maxLength={64} onChange={setName} />
        <button className={button} type="button" disabled={!name.trim()} onClick={() => perform((library) => {
          const next = name.trim();
          if (!available(next)) throw new Error("Use a different preset name.");
          update([...presets, { name: next, config }], next, library);
          setMessage("Preset saved in this browser.");
        })}>Save current settings</button>
        {presets.length > 0 && (
          <>
            <Choice label="Saved preset" value={selected} options={[["", "Choose a preset"], ...presets.map(({ name: title }) => [title, title] as const)]} onChange={setSelected} />
            {current && (
              <div className="flex flex-wrap gap-2">
                <button className={button} type="button" onClick={() => { onLoad(current.config); setMessage("Preset loaded."); }}>Load</button>
                <button className={button} type="button" disabled={!name.trim()} onClick={() => perform((library) => {
                  const next = name.trim();
                  if (!available(next)) throw new Error("Use a different preset name.");
                  update(presets.map((preset) => preset === current ? { ...preset, name: next } : preset), next, library);
                  setMessage("Preset renamed.");
                })}>Rename</button>
                <button className={button} type="button" onClick={() => perform((library) => {
                  update(presets.filter((preset) => preset !== current), "", library);
                  setMessage("Preset deleted.");
                })}>Delete</button>
              </div>
            )}
            <button className={button} type="button" onClick={() => perform((library) => onExport(library.serializePresets(presets), "iusedaily-studio-presets.json"))}>Export presets as JSON</button>
          </>
        )}
        <label className="grid gap-1 text-sm font-medium">
          Import preset JSON
          <input type="file" accept=".json,application/json" className="min-w-0 text-xs file:max-w-36 file:rounded-lg file:border-0 file:bg-muted file:p-2"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              void perform(async (library) => {
                if (file.size > 256 * 1024) throw new Error("Use a preset file up to 256 KB.");
                const imported = library.parsePresets(await file.text());
                if (imported.some((entry) => !available(entry.name))) throw new Error("Rename matching saved presets before importing duplicates.");
                update([...presets, ...imported], imported[0]?.name ?? selected, library);
                setMessage(`${imported.length} ${imported.length === 1 ? "preset" : "presets"} imported.`);
              });
            }} />
        </label>
        <p className="text-xs text-muted-foreground">Only settings are saved. Attach any background image or logo again after a reload.</p>
        {message && <p role="status" className="text-xs text-foreground">{message}</p>}
      </fieldset>
    </details>
  );
}
