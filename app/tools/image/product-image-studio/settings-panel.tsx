"use client";

import { useId, type ReactNode } from "react";
import {
  formats, imageAccept, studioLimits, studioPresets, type StudioConfig, type StudioFormat,
} from "@/src/components/tools/processors/image/product-studio/settings";

export const field = "h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-45";
export const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-45";
const hint = "text-xs leading-relaxed text-muted-foreground";

export function TextField({ label, value, onChange, placeholder, maxLength = 180 }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; maxLength?: number;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <input className={field} value={value} maxLength={maxLength} spellCheck={false} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function Choice<T extends string>({ label, value, options, onChange, disabled }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
      <select id={id} className={field} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value as T)}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </div>
  );
}

function NumberField({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (value: number) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-sm font-medium">
      {label}
      <input type="number" className={field} min={min} max={max} inputMode="numeric" value={value}
        onChange={(event) => {
          const amount = event.target.valueAsNumber;
          if (Number.isFinite(amount)) onChange(Math.max(min, Math.min(max, Math.round(amount))));
        }}
      />
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-9 items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-primary" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm font-medium">
      {label}
      <input type="color" className="h-11 w-14 rounded-lg border border-border bg-card focus-visible:outline-2 focus-visible:outline-primary" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function AssetField({ label, filename, onFile, clear }: { label: string; filename?: string; onFile: (file: File) => void; clear: () => void }) {
  return (
    <div className="min-w-0 space-y-2">
      <label className="grid min-w-0 gap-1 text-sm font-medium">
        {label}
        <input type="file" accept={imageAccept}
          className="block w-full min-w-0 rounded-xl border border-border p-2 text-xs file:rounded-md file:border-0 file:bg-muted file:p-1.5 focus-visible:outline-2 focus-visible:outline-primary"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onFile(file);
            event.target.value = "";
          }} />
      </label>
      {filename && <p className="wrap-anywhere text-xs text-muted-foreground">{filename} <button type="button" onClick={clear} className="ml-1 min-h-9 text-primary underline">Clear {label.toLowerCase()}</button></p>}
    </div>
  );
}

const axesX = [["left", "Left"], ["center", "Centre"], ["right", "Right"]] as const;
const axesY = [["top", "Top"], ["center", "Centre"], ["bottom", "Bottom"]] as const;

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group border-t border-border pt-3">
      <summary className="cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">{label}</summary>
      <div className="mt-3 grid gap-3">{children}</div>
    </details>
  );
}

export function SettingsPanel({ config, onChange, onPreset, disabled, individual, canUseAi, assets, onAsset, clearAsset, children }: {
  config: StudioConfig;
  onChange: (patch: Partial<StudioConfig>) => void;
  onPreset?: (id: string) => void;
  disabled: boolean;
  individual?: boolean;
  canUseAi: boolean;
  assets: { background?: string; logo?: string };
  onAsset: (key: "background" | "logo", file: File) => void;
  clearAsset: (key: "background" | "logo") => void;
  children?: ReactNode;
}) {
  const selectedPreset = studioPresets.find(({ id }) => id === config.preset);
  const marketplace = selectedPreset?.marketplace;
  const update = <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => onChange({ [key]: value });
  function dimensions(key: "width" | "height", value: number) {
    const other = key === "width" ? "height" : "width";
    const delta = { [key]: value };
    if (config.lockAspect) delta[other] = Math.max(1, Math.min(studioLimits.outputEdge, Math.round(value * config[other] / config[key])));
    onChange(delta);
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-4 disabled:opacity-60">
      {children}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-3">
          {onPreset && (
            <>
              <Choice label="Starting preset" value={config.preset} options={[
                ...studioPresets.map(({ id, label, width, height }) => [id, `${label} · ${width} × ${height}`] as const), ["custom", "Custom dimensions"],
              ]} onChange={onPreset} />
              {marketplace && (
                <p className={hint}>
                  {marketplace.guidance} Checked {marketplace.verified}. <a href={marketplace.url} target="_blank" rel="noreferrer" className="text-primary underline">Official guidance</a>
                </p>
              )}
            </>
          )}
          <Choice label="Canvas mode" value={config.sizing} options={[
            ["exact", "Exact canvas · fit image"], ["fit", "Fit within dimensions"], ["fill", "Fill and crop"], ["original", "Original size"],
          ]} onChange={(value) => update("sizing", value)} />
        </div>
        <div className="min-w-0 space-y-3">
          {config.sizing !== "original" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Width (px)" value={config.width} min={1} max={studioLimits.outputEdge} onChange={(value) => dimensions("width", value)} />
                <NumberField label="Height (px)" value={config.height} min={1} max={studioLimits.outputEdge} onChange={(value) => dimensions("height", value)} />
              </div>
              <Check label="Lock canvas aspect ratio" checked={config.lockAspect} onChange={(value) => update("lockAspect", value)} />
            </>
          )}
          <Check label="Prevent upscaling the product" checked={config.preventUpscale} onChange={(value) => update("preventUpscale", value)} />
          <p className={hint}>Canvas dimensions set the export. Product proportions are preserved. Product scale and padding change how the image sits inside it. Output limit {studioLimits.outputPixels / 1e6} MP.</p>
        </div>
        <div className="min-w-0">
          <Choice label="Output format" value={config.format} options={Object.entries(formats) as [StudioFormat, string][]}
            onChange={(value) => onChange({ format: value, ...(value === "jpeg" && config.background === "transparent" && { background: "white" }) })} />
        </div>
      </div>
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <Section label="Background">
          {canUseAi || config.ai ? (
            <Check label="Remove original background with AI" checked={config.ai} onChange={(value) => update("ai", value)} />
          ) : (
            <p className={hint}>AI needs a current browser with worker canvas and WebAssembly support.</p>
          )}
          <Choice label="Output background" value={config.background} options={[
            ...(config.format === "jpeg" ? [] : [["transparent", "Transparent (PNG / WebP)"] as const]),
            ["white", "Pure white"], ["black", "Black"], ["color", "Custom solid colour"], ["image", "Custom background image"],
          ]} onChange={(value) => update("background", value)} />
          {config.background === "color" && <Color label="Canvas colour" value={config.color} onChange={(value) => update("color", value)} />}
          {config.background === "image" && <AssetField label="Background image" filename={assets.background} onFile={(file) => onAsset("background", file)} clear={() => clearAsset("background")} />}
          <p className={hint}>{config.ai
            ? "The browser downloads model assets from iUseDaily when AI processing starts. Your images stay on this device."
            : "The canvas colour shows around the photo and through existing transparency. An opaque photo keeps its original background."}</p>
        </Section>
        <Section label="Placement and rotation">
          <Check label="Centre on visible foreground" checked={config.centerForeground} onChange={(value) => update("centerForeground", value)} />
          <p className={hint}>Uses AI or existing transparency when available. Otherwise placement uses the entire source.</p>
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Padding (%)" value={config.padding} min={0} max={40} onChange={(value) => update("padding", value)} />
            <NumberField label="Product scale (%)" value={config.scale} min={25} max={200} onChange={(value) => update("scale", value)} />
            <Choice label="Horizontal alignment" value={config.alignX} options={axesX} onChange={(value) => update("alignX", value)} />
            <Choice label="Vertical alignment" value={config.alignY} options={axesY} onChange={(value) => update("alignY", value)} />
            {individual && <>
              <NumberField label="Horizontal offset (%)" value={config.offsetX} min={-50} max={50} onChange={(value) => update("offsetX", value)} />
              <NumberField label="Vertical offset (%)" value={config.offsetY} min={-50} max={50} onChange={(value) => update("offsetY", value)} />
            </>}
          </div>
          <Choice label="Rotation" value={String(config.rotation) as "0" | "90" | "180" | "270"} options={[
            ["0", "None"], ["90", "90° clockwise"], ["180", "180°"], ["270", "90° counterclockwise"],
          ]} onChange={(value) => update("rotation", Number(value) as StudioConfig["rotation"])} />
        </Section>
        <Section label="Watermark">
          {marketplace?.noWatermark ? <p className={hint}>Watermarks are disabled for this marketplace preset.</p> : (
            <>
              <Choice label="Watermark type" value={config.watermark} options={[
                ["none", "None"], ["text", "Text"], ["logo", "Logo image"],
              ]} onChange={(value) => update("watermark", value)} />
              {config.watermark === "text" && (
                <>
                  <TextField label="Watermark text" value={config.watermarkText} onChange={(value) => update("watermarkText", value)} />
                  <Color label="Text colour" value={config.watermarkColor} onChange={(value) => update("watermarkColor", value)} />
                  <div className="grid grid-cols-2 gap-2">
                    <NumberField label="Font size (px)" value={config.watermarkSize} min={6} max={500} onChange={(value) => update("watermarkSize", value)} />
                    <NumberField label="Text rotation (°)" value={config.watermarkRotation} min={-180} max={180} onChange={(value) => update("watermarkRotation", value)} />
                  </div>
                </>
              )}
              {config.watermark === "logo" && (
                <>
                  <AssetField label="Logo image" filename={assets.logo} onFile={(file) => onAsset("logo", file)} clear={() => clearAsset("logo")} />
                  <NumberField label="Logo width (%)" value={config.logoScale} min={5} max={100} onChange={(value) => update("logoScale", value)} />
                </>
              )}
              {config.watermark !== "none" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <NumberField label="Opacity (%)" value={config.watermarkOpacity} min={0} max={100} onChange={(value) => update("watermarkOpacity", value)} />
                    <NumberField label="Watermark padding (px)" value={config.watermarkPadding} min={0} max={500} onChange={(value) => update("watermarkPadding", value)} />
                  </div>
                  <Choice label="Watermark position" value={config.watermarkPosition} options={[
                    ["top-left", "Top left"], ["top-right", "Top right"], ["center", "Centre"], ["bottom-left", "Bottom left"], ["bottom-right", "Bottom right"],
                  ]} onChange={(value) => update("watermarkPosition", value)} />
                  <p className={hint}>Process one image to preview the watermark before processing the rest.</p>
                </>
              )}
            </>
          )}
        </Section>
        <Section label="Quality and compression">
          {config.format === "png" ? <p className={hint}>PNG uses lossless encoding and can be larger than the source.</p> : (
            <>
              {!config.originalQuality && <NumberField label="Encoding quality (%)" value={config.quality} min={10} max={100} onChange={(value) => update("quality", value)} />}
              <NumberField label="Size target (KB, 0 to disable)" value={config.targetKiB} min={0} max={15000} onChange={(value) => update("targetKiB", value)} />
              <p className={hint}>The studio tries lower quality without changing canvas dimensions and reports when the target cannot be met.</p>
            </>
          )}
          <Check label="Use original quality where possible" checked={config.originalQuality} onChange={(value) => update("originalQuality", value)} />
          <Check label="Remove source metadata" checked={config.stripMetadata} onChange={(value) => update("stripMetadata", value)} />
          <p className={hint}>Canvas exports omit source EXIF. Original quality reuses compatible bytes only in Original size without edits, foreground centering, a size target or metadata removal. Otherwise it uses the highest browser encoding quality.</p>
        </Section>
      </div>
    </fieldset>
  );
}
