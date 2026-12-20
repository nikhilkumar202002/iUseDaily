"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { convertCssUnit, cssUnits, defaultUnitContext, formatCssNumber, type CssUnit, type UnitContext } from "@/src/components/tools/processors/developer/css-tools";
import { CopyButton, Notice, Segmented, fieldClass } from "../ui";

const contextFields: [keyof UnitContext, string, string][] = [
  ["rootFontSize", "Root font size (px)", "Used by rem"],
  ["parentFontSize", "Parent font size (px)", "Used by em"],
  ["viewportWidth", "Viewport width (px)", "Used by vw"],
  ["viewportHeight", "Viewport height (px)", "Used by vh"],
  ["reference", "Percentage reference (px)", "Size of the containing value % refers to"],
];

export default function CssUnitConverter() {
  const [value, setValue] = useState("24");
  const [from, setFrom] = useState<CssUnit>("px");
  const [context, setContext] = useState<Record<keyof UnitContext, string>>(
    () => Object.fromEntries(Object.entries(defaultUnitContext).map(([key, number]) => [key, String(number)])) as Record<keyof UnitContext, string>,
  );
  const resultObservation = useMemo(() => measureToolResult(() => {
    try {
      const numbers = Object.fromEntries(Object.entries(context).map(([key, text]) => [key, Number(text)])) as UnitContext;
      if (!value.trim()) return undefined;
      return { values: convertCssUnit(Number(value), from, numbers) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }), [value, from, context]);
  const result = resultObservation.value;
  useToolResult("convert", resultObservation, result ? (Boolean(result.values) ? "complete" : "invalid_input") : false);

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
        <label className="grid gap-1 text-sm font-medium">Value
          <input value={value} onChange={(event) => setValue(event.target.value)} inputMode="decimal" className={`${fieldClass} font-mono text-base`} />
        </label>
        <Segmented label="From unit" value={from} onChange={setFrom} size="sm" options={cssUnits.map((unit) => [unit, unit] as const)} />
      </div>
      {result?.error && <Notice tone="error" role="alert">{result.error}</Notice>}
      {result?.values && (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Converted values">
          {cssUnits.map((unit) => {
            const text = `${formatCssNumber(result.values[unit])}${unit}`;
            return (
              <li key={unit} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${unit === from ? "border-[#6366F1]" : "border-border"}`}>
                <span className="font-mono text-lg">{text}</span>
                <CopyButton text={text} />
              </li>
            );
          })}
        </ul>
      )}
      <fieldset className="grid gap-3 rounded-2xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold">Context</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {contextFields.map(([key, label, hint]) => (
            <label key={key} className="grid gap-1 text-sm font-medium">{label}
              <input value={context[key]} onChange={(event) => setContext({ ...context, [key]: event.target.value })} inputMode="decimal" className={`${fieldClass} font-mono`} />
              <span className="text-xs font-normal text-muted-foreground">{hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Notice tone="info">em and % depend on where the value is used; set the context to match the element. Values are rounded to 4 decimal places.</Notice>
    </div>
  );
}
