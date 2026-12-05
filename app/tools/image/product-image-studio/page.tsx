"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Download, GripVertical, Images, Trash2 } from "lucide-react";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { FileUpload, ProcessingButton, ToolError } from "@/src/components/tools/shared";
import { Comparison } from "@/src/components/tools/shared/image-comparison";
import { formatBytes } from "@/src/components/tools/processors/other/other-utils";
import { applyStudioPreset, formats, imageAccept, studioLimits } from "@/src/components/tools/processors/image/product-studio/settings";
import { studioMetadata } from "./content";
import { SavedStudioPresets } from "./presets";
import { button, Choice, primary, SettingsPanel, TextField } from "./settings-panel";
import { useStudio } from "./use-studio";

const reorderType = "application/x-iusedaily-studio-image";

function ActionIcon({ label, unavailable, onClick, children }: { label: string; unavailable?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} aria-disabled={unavailable}
      onClick={unavailable ? undefined : onClick}
      className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary aria-disabled:opacity-35">
      {children}
    </button>
  );
}

export default function ProductImageStudioPage() {
  const studio = useStudio();
  const { items, selected, done, failed, active, editing, busy, progress } = studio;
  const configuration = useRef<HTMLDetailsElement>(null);
  const upload = useRef<HTMLDivElement>(null);
  const settings = editing ? studio.configFor(editing) : studio.config;
  const fields = editing && studio.fieldsFor(editing);
  const attachments = editing ? editing.assets : studio.assets;
  const aiFailures = failed.filter((item) => studio.configFor(item).ai);

  const workspace = (
    <div className="min-w-0 space-y-5">
      <div ref={upload}>
        <FileUpload
          accept={imageAccept}
          maxSizeMB={studioLimits.fileMiB}
          maxFiles={studioLimits.files}
          multiple
          compact={items.length > 0}
          validateSelection={false}
          title="Drop product images here"
          browseLabel={items.length ? "Add more images" : "Browse product images"}
          disabled={busy && !studio.reading}
          isReading={studio.reading}
          acceptedTypesLabel="JPG, JPEG, PNG, WebP"
          onFilesSelected={studio.addImages}
        />
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Up to {studioLimits.inputPixels / 1e6} MP and {studioLimits.inputEdge.toLocaleString("en-US")} px per side. Batch limit {studioLimits.collectionMiB} MB and {studioLimits.collectionPixels / 1e6} MP total.
      </p>
      <p role="status" className="sr-only">{studio.announcement}</p>
      {studio.error && <ToolError title="Studio notice" message={studio.error} onDismiss={() => studio.setError("")} />}
      {items.length > 0 && (
        <section aria-labelledby="product-collection" className="space-y-3">
          <div>
            <h2 id="product-collection" className="text-base font-semibold">Image collection</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {selected.length} selected of {items.length} · {formatBytes(studio.totalBytes)} source files · {done.length} completed
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} disabled={busy || selected.length === items.length} onClick={() => studio.selection(() => true)}>Select all</button>
            <button type="button" className={button} disabled={busy || !selected.length} onClick={() => studio.selection(() => false)}>Deselect all</button>
            <button type="button" className={button} disabled={busy || items.length < 2} onClick={() => studio.sort("name")}>Sort by filename</button>
            <button type="button" className={button} disabled={busy || items.length < 2} onClick={() => studio.sort("size")}>Sort by size</button>
            <button type="button" className={button} disabled={busy} onClick={() => {
              studio.removeImages(new Set(items.map(({ id }) => id)));
              upload.current?.querySelector("button")?.focus();
            }}>Clear all</button>
          </div>
          <ol className="grid gap-3 md:grid-cols-2">
            {items.map((item, index) => {
              const file = item.input.file;
              return (
                <li key={item.id} className={`min-w-0 rounded-xl border p-3 ${active?.id === item.id ? "border-primary" : "border-border"}`}
                  onDragOver={(event) => {
                    if (!busy && event.dataTransfer.types.includes(reorderType)) {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }
                  }}
                  onDrop={(event) => {
                    if (!event.dataTransfer.types.includes(reorderType)) return;
                    event.preventDefault();
                    studio.move(event.dataTransfer.getData(reorderType), index);
                  }}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <label className="grid size-11 shrink-0 place-items-center">
                      <span className="sr-only">Select {file.name}, image {index + 1}</span>
                      <input type="checkbox" checked={item.selected} disabled={busy} className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-primary" onChange={(event) => studio.selectRow(item.id, event.target.checked)} />
                    </label>
                    <Image src={item.sourceUrl} alt="" unoptimized width={48} height={48} className="size-12 shrink-0 rounded-lg border border-border bg-muted object-contain" />
                    <div className="min-w-0 flex-1">
                      <button type="button" aria-pressed={active?.id === item.id} className="block w-full truncate rounded text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary" title={`Inspect ${file.name}`} onClick={() => studio.setActiveId(item.id)}>
                        {file.name}
                      </button>
                      <p className="mt-0.5 text-xs text-muted-foreground">{item.input.width} × {item.input.height} px · {formatBytes(file.size)}</p>
                      <p className="mt-0.5 wrap-anywhere text-xs text-muted-foreground">{item.result ? "Output" : "Output preview"} · {item.result?.filename ?? studio.nextNames.get(item.id)}</p>
                    </div>
                    <span draggable={!busy && items.length > 1} aria-hidden="true" title="Drag to reorder"
                      className="grid size-9 shrink-0 cursor-grab place-items-center text-muted-foreground active:cursor-grabbing"
                      onDragStart={(event) => {
                        event.dataTransfer.setData(reorderType, item.id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                    ><GripVertical className="size-4" /></span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
                    <div className="min-w-0 text-xs text-muted-foreground">
                      <span className={item.status === "Failed" ? "font-semibold text-destructive" : "font-semibold text-foreground"}>{item.status}</span>
                      {studio.hasEdits(item) && <span> · Individual overrides</span>}
                    </div>
                    <div className="flex">
                      <ActionIcon label={`Move image ${index + 1} up`} unavailable={busy || index === 0} onClick={() => studio.move(item.id, index - 1)}><ArrowUp aria-hidden="true" className="size-4" /></ActionIcon>
                      <ActionIcon label={`Move image ${index + 1} down`} unavailable={busy || index === items.length - 1} onClick={() => studio.move(item.id, index + 1)}><ArrowDown aria-hidden="true" className="size-4" /></ActionIcon>
                      <ActionIcon label={`Remove image ${index + 1}`} unavailable={busy} onClick={() => {
                        studio.removeImages(new Set([item.id]));
                        upload.current?.querySelector("button")?.focus();
                      }}><Trash2 aria-hidden="true" className="size-4" /></ActionIcon>
                    </div>
                  </div>
                  {item.error && <p className="mt-1 wrap-anywhere text-xs text-destructive">{item.error}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );

  const processingSettings = (
    <section aria-labelledby="studio-settings" className="min-w-0 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 id="studio-settings" className="mb-4 text-lg font-semibold">Processing settings</h2>
      <details ref={configuration} open className="min-w-0 scroll-mt-20">
        <summary className="mb-3 cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">
          {editing ? "Individual image settings" : "Shared batch settings"}
        </summary>
        <SettingsPanel
          key={editing?.id ?? "batch"}
          config={settings}
          onChange={(patch) => {
            if (editing) studio.editItem(editing.id, { overrides: { ...editing.overrides, ...patch } });
            else studio.setConfig({ ...studio.config, ...patch });
          }}
          onPreset={editing ? undefined : (id) => studio.setConfig(applyStudioPreset(studio.config, id))}
          disabled={busy}
          individual={Boolean(editing)}
          canUseAi={studio.canUseAi}
          assets={{ background: attachments.background?.name, logo: attachments.logo?.name }}
          onAsset={studio.addAsset}
          clearAsset={(key) => studio.setAsset(key)}
        >
          {editing && fields && (
            <div className="space-y-3 rounded-xl border border-border p-3">
              <p className="wrap-anywhere text-sm font-semibold">{editing.input.file.name}</p>
              <p className="text-xs text-muted-foreground">Edited fields override the shared workflow. Attachments use the batch file until you choose a separate one for this image.</p>
              <TextField label="Individual output filename" value={fields.outputFilename ?? ""} placeholder={studio.nextNames.get(editing.id)} onChange={(value) => studio.editItem(editing.id, { fields: { ...editing.fields, outputFilename: value } })} />
              <TextField label="Image SKU" value={fields.sku ?? ""} onChange={(value) => studio.editItem(editing.id, { fields: { ...editing.fields, sku: value } })} />
              <TextField label="Image product name" value={fields.productName ?? ""} onChange={(value) => studio.editItem(editing.id, { fields: { ...editing.fields, productName: value } })} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className={button} onClick={() => studio.editItem(editing.id, { overrides: {}, fields: {}, assets: {} })}>Reset to batch settings</button>
                <button type="button" className={button} onClick={() => studio.setEditingId(undefined)}>Back to batch settings</button>
              </div>
            </div>
          )}
        </SettingsPanel>
        {!editing && (
          <fieldset disabled={busy} className="mt-4 grid min-w-0 items-start gap-3 sm:grid-cols-2">
            <details className="min-w-0 rounded-xl border border-border p-3">
              <summary className="cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">Filenames and SKU mapping</summary>
              <div className="mt-3 grid min-w-0 gap-3">
                <Choice label="Filename mode" value={studio.config.naming} options={[
                  ["original", "Keep original stem"], ["prefix", "Add prefix"], ["suffix", "Add suffix"], ["sequence", "Sequential numbering"], ["product", "Product name and sequence"], ["sku", "SKU-based filename"],
                ]} onChange={(value) => studio.setConfig({ ...studio.config, naming: value })} />
                {studio.config.naming !== "original" && <TextField label="Naming text" value={studio.config.nameText}
                  placeholder={studio.config.naming === "sku" ? "Fallback SKU" : "Optional batch text"}
                  onChange={(value) => studio.setConfig({ ...studio.config, nameText: value })} />}
                <label className="grid min-w-0 gap-1 text-sm font-medium">
                  Import SKU mapping CSV
                  <input type="file" accept=".csv,text/csv" className="block w-full min-w-0 rounded-lg border border-border p-2 text-xs file:rounded-sm file:border-0 file:bg-muted file:p-1.5"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void studio.importMapping(file);
                      event.target.value = "";
                    }} />
                </label>
                <p className="wrap-anywhere text-xs text-muted-foreground">Columns include original_filename and at least one of sku, product_name or output_filename.</p>
                {studio.mapping.size > 0 && <button type="button" className={button} onClick={() => studio.setMapping(new Map())}>Clear mapping ({studio.mapping.size} {studio.mapping.size === 1 ? "row" : "rows"})</button>}
              </div>
            </details>
            <SavedStudioPresets config={studio.config} onLoad={studio.setConfig} onExport={studio.downloadText} />
          </fieldset>
        )}
      </details>
      {items.length > 0 && (
        <div className="mt-5 space-y-3 border-t border-border pt-5">
          <ProcessingButton
            label={selected.length ? `Process selected (${selected.length})` : "Process selected images"}
            loadingLabel="Processing batch"
            isProcessing={Boolean(progress)}
            disabled={busy || !selected.length}
            onClick={() => studio.run(selected.map(({ id }) => id))}
            onCancel={progress ? studio.cancel : undefined}
            icon={Images}
          />
          {progress && (
            <div className="space-y-2">
              <p role="status" className="wrap-anywhere text-sm text-muted-foreground">{progress.done} of {progress.total} finished · {progress.name} · {progress.stage.text}</p>
              <progress className="block w-full accent-primary" aria-label="Batch progress" max={progress.total} value={progress.done} />
              {progress.stage.bytes && <progress className="block w-full accent-primary" aria-label="AI model download progress" max={progress.stage.bytes.total} value={progress.stage.bytes.current} />}
            </div>
          )}
          {failed.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} disabled={busy} onClick={() => studio.run(failed.map(({ id }) => id))}>Retry failed images</button>
              {aiFailures.length > 0 && <button type="button" className={button} disabled={busy} onClick={() => studio.run(aiFailures.map(({ id }) => id), true)}>Retry without background removal</button>}
              <button type="button" className={button} disabled={busy} onClick={() => studio.selection((item) => item.selected && item.status !== "Failed")}>Skip failed images</button>
            </div>
          )}
        </div>
      )}
    </section>
  );

  const output = active?.result;
  const results = (
    <div className="space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-8">
      {active && (
        <section aria-labelledby="inspect-product-image" className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="inspect-product-image" className="text-lg font-semibold">Inspect image</h2>
              <p className="mt-1 wrap-anywhere text-sm text-muted-foreground">{active.input.file.name} · {active.input.width} × {active.input.height} px · {formatBytes(active.input.file.size)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} disabled={busy} onClick={() => {
                studio.setEditingId(active.id);
                if (configuration.current) {
                  configuration.current.open = true;
                  configuration.current.querySelector("summary")?.focus({ preventScroll: true });
                  configuration.current.scrollIntoView({ block: "start", behavior: "instant" });
                }
              }}>Edit this image</button>
              <button type="button" className={button} disabled={busy} onClick={() => studio.run([active.id])}>{output ? "Reprocess this image" : "Process this image"}</button>
            </div>
          </div>
          <Comparison
            key={active.id} allowSlider={false} original={active.sourceUrl} cutout={output?.previewUrl}
            width={active.input.width} height={active.input.height}
            outputWidth={output?.width} outputHeight={output?.height} outputLabel="Processed image"
          />
          {output && (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 text-sm text-muted-foreground">
                <p className="wrap-anywhere font-medium text-foreground">{output.filename}</p>
                <p>{formats[output.format]} · {output.width} × {output.height} px · {formatBytes(output.blob.size)}
                  {output.blob.size === active.input.file.size ? " · Same size" : ` · ${formatBytes(Math.abs(output.blob.size - active.input.file.size))} ${output.blob.size > active.input.file.size ? "larger" : "smaller"}`}
                </p>
                {output.aiApplied && <p>AI background removal applied.</p>}
                {output.aiSkipped && <p>AI skipped by request. The source background was kept.</p>}
                {output.warning && <p className="text-foreground">{output.warning}</p>}
              </div>
              <a className={primary} href={output.url} download={output.filename}><Download aria-hidden="true" className="size-4" /> Download this image</a>
            </div>
          )}
        </section>
      )}
      {items.length > 0 && (
        <section aria-labelledby="studio-downloads" className="space-y-3 border-t border-border pt-5">
          <h2 id="studio-downloads" className="text-base font-semibold">Batch downloads</h2>
          <p className="text-xs text-muted-foreground">Archives include successful results. Processing reports include all current images and show errors where applicable.</p>
          <label className="flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={studio.includeOriginals} disabled={busy} onChange={(event) => {
              studio.setIncludeOriginals(event.target.checked);
              studio.clearArchive();
            }} /> Include originals in the ZIP
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={button} type="button" disabled={busy || !selected.some((item) => item.result)} onClick={() => studio.pack(true)}>Prepare selected ZIP</button>
            <button className={button} type="button" disabled={busy || !done.length} onClick={() => studio.pack(false)}>Prepare all successful images ZIP</button>
            <button className={button} type="button" disabled={busy} onClick={studio.downloadReport}>Download CSV report</button>
          </div>
          {studio.packaging && <p role="status" className="text-sm text-muted-foreground">Preparing ZIP archive…</p>}
          {studio.archive && <a className={primary} href={studio.archive.url} download={studio.archive.name}><Download aria-hidden="true" className="size-4" /> Download ZIP</a>}
        </section>
      )}
    </div>
  );

  return (
    <ToolPageLayout
      tool={studioMetadata}
      workspaceContent={workspace}
      resultContent={(
        <div className="space-y-6">
          {processingSettings}
          {items.length > 0 && results}
        </div>
      )}
    />
  );
}
