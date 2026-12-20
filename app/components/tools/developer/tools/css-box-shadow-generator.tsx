"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { shadowCss, type ShadowLayer } from "@/src/components/tools/processors/developer/css-tools";
import { CheckField, CopyButton, EditorPanel, Notice, ResetButton, fieldClass, monoBox, smallButton } from "../ui";

const initial: ShadowLayer[] = [
  { id: "a", x: 0, y: 1, blur: 3, spread: 0, color: "#0f172a", opacity: 0.12, inset: false },
  { id: "b", x: 0, y: 10, blur: 30, spread: -6, color: "#0f172a", opacity: 0.2, inset: false },
];
const sliders: [keyof ShadowLayer, string, number, number][] = [["x", "Offset X", -100, 100], ["y", "Offset Y", -100, 100], ["blur", "Blur", 0, 200], ["spread", "Spread", -100, 100]];

export default function CssBoxShadowGenerator() {
  const [layers, setLayers] = useState(initial);
  const [nextId, setNextId] = useState(0);
  const [radius, setRadius] = useState(16);
  const [surface, setSurface] = useState("#ffffff");
  const [canvas, setCanvas] = useState("#f1f5f9");
  const cssObservation = useMemo(() => measureToolResult(() => {
    try { return { value: shadowCss(layers) }; } catch (error) { return { error: (error as Error).message }; }
  }), [layers]);
  const css = cssObservation.value;
  useToolResult("generate", cssObservation, Boolean(css.value) ? "complete" : "invalid_input");
  const update = (id: string, patch: Partial<ShadowLayer>) => setLayers(layers.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)));
  const declaration = css.value ? `box-shadow: ${css.value};` : "";

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid place-items-center rounded-2xl border border-border p-10 sm:p-16" style={{ background: canvas }}>
        <div role="img" aria-label="Box shadow preview" className="size-40 sm:size-48" style={{ background: surface, borderRadius: radius, boxShadow: css.value }} />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1 text-sm font-medium">Corner radius: {radius}px
          <input type="range" min={0} max={96} value={radius} onChange={(event) => setRadius(Number(event.target.value))} className="w-40 accent-[#6366F1]" />
        </label>
        <label className="grid gap-1 text-sm font-medium">Box colour<input type="color" value={surface} onChange={(event) => setSurface(event.target.value)} className="h-10 w-14 rounded border border-border bg-transparent" /></label>
        <label className="grid gap-1 text-sm font-medium">Background<input type="color" value={canvas} onChange={(event) => setCanvas(event.target.value)} className="h-10 w-14 rounded border border-border bg-transparent" /></label>
        <ResetButton label="Reset" onClick={() => setLayers(initial)} />
        <button type="button" className={smallButton} disabled={layers.length >= 6}
          onClick={() => { setLayers([...layers, { id: `l${nextId}`, x: 0, y: 4, blur: 12, spread: 0, color: "#000000", opacity: 0.15, inset: false }]); setNextId(nextId + 1); }}>
          <Plus aria-hidden="true" className="size-3.5" />Add layer
        </button>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {layers.map((layer, index) => (
          <fieldset key={layer.id} className="grid gap-3 rounded-2xl border border-border p-4">
            <div className="flex items-center justify-between">
              <legend className="text-sm font-semibold">Layer {index + 1}</legend>
              <button type="button" className={smallButton} aria-label={`Remove layer ${index + 1}`} onClick={() => setLayers(layers.filter(({ id }) => id !== layer.id))}><Trash2 aria-hidden="true" className="size-3.5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {sliders.map(([key, label, min, max]) => (
                <label key={key} className="grid text-xs font-medium">{label}: {layer[key] as number}px
                  <input type="range" min={min} max={max} value={layer[key] as number} onChange={(event) => update(layer.id, { [key]: Number(event.target.value) })} className="accent-[#6366F1]" />
                </label>
              ))}
              <label className="grid text-xs font-medium">Opacity: {Math.round(layer.opacity * 100)}%
                <input type="range" min={0} max={100} value={Math.round(layer.opacity * 100)} onChange={(event) => update(layer.id, { opacity: Number(event.target.value) / 100 })} className="accent-[#6366F1]" />
              </label>
              <div className="flex items-end gap-2">
                <input type="color" aria-label={`Layer ${index + 1} colour`} value={layer.color} onChange={(event) => update(layer.id, { color: event.target.value })} className="h-10 w-12 rounded border border-border bg-transparent" />
                <input aria-label={`Layer ${index + 1} hex colour`} value={layer.color} onChange={(event) => /^#[0-9a-f]{0,6}$/i.test(event.target.value) && update(layer.id, { color: event.target.value })} className={`${fieldClass} min-w-0 font-mono`} />
              </div>
            </div>
            <CheckField label="Inset" checked={layer.inset} onChange={(inset) => update(layer.id, { inset })} />
          </fieldset>
        ))}
      </div>
      {css.error && <Notice tone="error" role="alert">{css.error}</Notice>}
      <EditorPanel title="CSS" actions={<CopyButton text={declaration} disabled={!declaration} />}>
        <pre className={`${monoBox} whitespace-pre-wrap`}>{declaration || "box-shadow: none;"}</pre>
      </EditorPanel>
    </div>
  );
}
