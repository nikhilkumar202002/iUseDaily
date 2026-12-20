"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { gradientCss, type ColorStop, type Gradient } from "@/src/components/tools/processors/developer/css-tools";
import { CopyButton, EditorPanel, Notice, ResetButton, Segmented, fieldClass, monoBox, smallButton } from "../ui";

const initial: Gradient = {
  type: "linear", angle: 135, shape: "ellipse", position: "center",
  stops: [{ id: "a", color: "#6366f1", alpha: 1, position: 0 }, { id: "b", color: "#ec4899", alpha: 1, position: 100 }],
};
const positions = ["center", "top", "bottom", "left", "right", "top left", "top right", "bottom left", "bottom right"];

export default function CssGradientGenerator() {
  const [gradient, setGradient] = useState<Gradient>(initial);
  const [nextId, setNextId] = useState(0);
  const cssObservation = useMemo(() => measureToolResult(() => {
    try { return { value: gradientCss(gradient) }; } catch (error) { return { error: (error as Error).message }; }
  }), [gradient]);
  const css = cssObservation.value;
  useToolResult("generate", cssObservation, Boolean(css.value) ? "complete" : "invalid_input");
  const setStop = (id: string, patch: Partial<ColorStop>) => setGradient({ ...gradient, stops: gradient.stops.map((stop) => (stop.id === id ? { ...stop, ...patch } : stop)) });
  const declaration = css.value ? `background: ${css.value};` : "";

  return (
    <div className="grid min-w-0 gap-5">
      <div aria-label="Gradient preview" role="img" className="h-48 rounded-2xl border border-border sm:h-64"
        style={{ background: css.value ? `${css.value}, repeating-conic-gradient(#e5e7eb 0% 25%, #fff 0% 50%) 50% / 16px 16px` : undefined }} />
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Type" value={gradient.type} onChange={(type) => setGradient({ ...gradient, type })} size="sm" options={[["linear", "Linear"], ["radial", "Radial"], ["conic", "Conic"]]} />
        {gradient.type !== "radial" && (
          <label className="grid gap-1 text-sm font-medium">{gradient.type === "linear" ? "Angle" : "Start angle"}: {gradient.angle}°
            <input type="range" min={0} max={360} value={gradient.angle} onChange={(event) => setGradient({ ...gradient, angle: Number(event.target.value) })} className="w-48 accent-[#6366F1]" />
          </label>
        )}
        {gradient.type === "radial" && <Segmented label="Shape" value={gradient.shape} onChange={(shape) => setGradient({ ...gradient, shape })} size="sm" options={[["ellipse", "Ellipse"], ["circle", "Circle"]]} />}
        {gradient.type !== "linear" && (
          <label className="grid gap-1 text-sm font-medium">Centre
            <select value={gradient.position} onChange={(event) => setGradient({ ...gradient, position: event.target.value })} className={fieldClass}>
              {positions.map((position) => <option key={position}>{position}</option>)}
            </select>
          </label>
        )}
        <ResetButton label="Reset" onClick={() => setGradient(initial)} />
      </div>

      <fieldset className="grid gap-2">
        <div className="flex items-center justify-between">
          <legend className="text-sm font-semibold">Colour stops</legend>
          <button type="button" className={smallButton} disabled={gradient.stops.length >= 8}
            onClick={() => { setGradient({ ...gradient, stops: [...gradient.stops, { id: `s${nextId}`, color: "#22c55e", alpha: 1, position: 50 }] }); setNextId(nextId + 1); }}>
            <Plus aria-hidden="true" className="size-3.5" />Add stop
          </button>
        </div>
        {gradient.stops.map((stop, index) => (
          <div key={stop.id} className="grid grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[auto_minmax(0,7rem)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <input type="color" aria-label={`Stop ${index + 1} colour`} value={stop.color} onChange={(event) => setStop(stop.id, { color: event.target.value })} className="h-10 w-12 rounded border border-border bg-transparent" />
            <input aria-label={`Stop ${index + 1} hex`} value={stop.color} onChange={(event) => /^#[0-9a-f]{0,6}$/i.test(event.target.value) && setStop(stop.id, { color: event.target.value })} className={`${fieldClass} col-span-2 min-w-0 font-mono sm:col-span-1`} />
            <label className="col-span-2 grid min-w-0 text-xs sm:col-span-1">Position {stop.position}%
              <input type="range" min={0} max={100} value={stop.position} onChange={(event) => setStop(stop.id, { position: Number(event.target.value) })} className="w-full min-w-0 accent-[#6366F1]" />
            </label>
            <label className="col-span-2 grid min-w-0 text-xs sm:col-span-1">Opacity {Math.round(stop.alpha * 100)}%
              <input type="range" min={0} max={100} value={Math.round(stop.alpha * 100)} onChange={(event) => setStop(stop.id, { alpha: Number(event.target.value) / 100 })} className="w-full min-w-0 accent-[#6366F1]" />
            </label>
            <button type="button" className={`${smallButton} col-start-4 row-start-1 sm:col-start-5`} aria-label={`Remove stop ${index + 1}`} disabled={gradient.stops.length <= 2}
              onClick={() => setGradient({ ...gradient, stops: gradient.stops.filter(({ id }) => id !== stop.id) })}><Trash2 aria-hidden="true" className="size-3.5" /></button>
          </div>
        ))}
      </fieldset>
      {css.error && <Notice tone="error" role="alert">{css.error}</Notice>}
      <EditorPanel title="CSS" actions={<CopyButton text={declaration} disabled={!declaration} />}>
        <pre className={`${monoBox} whitespace-pre-wrap`}>{declaration}</pre>
      </EditorPanel>
    </div>
  );
}
