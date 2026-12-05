"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { ArtField } from "@/app/components/tools/business/art-field";
import { buttonClass, cardClass, CheckField, DownloadLink, fieldClass, hintClass, primaryClass, safeFilename, Section, SelectField, Tabs, TextField, useFileResult } from "@/app/components/tools/business/controls";
import { DataTable } from "@/app/components/tools/business/data-table";
import { LocalPresets } from "@/app/components/tools/business/local-presets";
import { PdfPreview } from "@/app/components/tools/business/pdf-preview";
import { TableImporter, type ImportedTable } from "@/app/components/tools/business/table-importer";
import { barcodeFormats, baseLabel, baseSheet, blankProduct, dimensionPresets, labelFields, labelSchema, labelTemplate, labelTemplates, makeLabel, planSheet, productColumns, sheetKinds, type Label, type LabelConfig, type Product, type SheetConfig } from "@/src/components/tools/processors/business/barcode";
import { currencies } from "@/src/components/tools/processors/business/document";
import type { LabelOutcome } from "@/src/components/tools/processors/business/label-export";
import { makeDataset } from "@/src/components/tools/processors/tabular/cleaner";
import { encodeDelimited } from "@/src/components/tools/processors/tabular/delimited";
import { metadata } from "./content";

const choices = <T extends string>(values: readonly T[]) => values.map((value) => [value, value] as const);
const maxBatch = 250;
const columnsToFields = {
  product_name: "name", sku: "sku", barcode_value: "value", barcode_type: "format", price: "price", mrp: "mrp", currency: "currency",
  batch_number: "batch", manufacturing_date: "made", expiry_date: "expires", copies: "copies",
} satisfies Record<typeof productColumns[number], keyof Product>;
type Mapping = Partial<Record<typeof productColumns[number], string>>;
type Entry = { row: number; product: Product };
const sampleRows = [
  [...productColumns],
  ["Sample tea 250 g", "SKU-001", "SKU-001", "Code 128", "4.99", "5.99", "USD", "B01", "2026-01-15", "2027-01-15", "2"],
  ["Sample coffee 500 g", "SKU-002", "4006381333931", "EAN-13", "9.50", "", "USD", "B02", "", "", "1"],
  ["Shelf A1 asset", "ASSET-0007", "ASSET-0007", "QR Code", "", "", "", "", "", "", "1"],
];
const formats = [["pdf", "Printable PDF"], ["svg", "Individual SVG"], ["png", "Individual PNG"], ["svg-zip", "Bulk SVG ZIP"], ["png-zip", "Bulk PNG ZIP"], ["report", "Generation report (CSV)"]] as const;

function Numeric({ label, value, onChange, min = 0, max = 1500, step = .1 }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number }) {
  return <label className="grid gap-1 text-sm font-medium">{label}
    <input type="number" className={fieldClass} value={value} min={min} max={max} step={step} onChange={(event) => onChange(Number(event.target.value))} />
  </label>;
}

function Designer({ config, logo, onChange, onLogo }: { config: LabelConfig; logo: string; onChange: (config: LabelConfig) => void; onLogo: (value: string) => void }) {
  const [units, setUnits] = useState("mm");
  const scale = units === "mm" ? 1 : 25.4;
  const display = (value: number) => Number((value / scale).toFixed(4));
  const dimension = dimensionPresets.find((preset) => preset === `${config.width} × ${config.height} mm`) ?? "Custom";
  function patch(value: Partial<LabelConfig>) { onChange({ ...config, ...value }); }
  return <>
    <section className={cardClass} aria-label="Label dimensions and format">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label="Label template" value={config.template} choices={choices(labelTemplates)} onChange={(template) => onChange(labelTemplate(template))} />
        <SelectField label="Barcode format" value={config.format} choices={choices(barcodeFormats)} onChange={(format) => patch({ format })} />
        <SelectField label="Label size preset" value={dimension} choices={choices(dimensionPresets)} onChange={(preset) => {
          if (preset === "Custom") { if (dimension !== "Custom") patch({ width: config.width + .1 }); return; }
          const [width, height] = (preset.match(/\d+/g) ?? []).map(Number);
          patch({ width, height });
        }} />
        <SelectField label="Dimension units" value={units} choices={[["mm", "Millimetres"], ["in", "Inches"]]} onChange={setUnits} />
        <Numeric label={`Label width (${units})`} value={display(config.width)} min={10 / scale} max={320 / scale} step={units === "mm" ? .1 : .01} onChange={(width) => patch({ width: width * scale })} />
        <Numeric label={`Label height (${units})`} value={display(config.height)} min={10 / scale} max={420 / scale} step={units === "mm" ? .1 : .01} onChange={(height) => patch({ height: height * scale })} />
      </div>
      <CheckField label="Calculate a missing GTIN check digit" checked={config.check} onChange={(check) => patch({ check })} />
    </section>
    <Section title="Symbol quality and label fields">
      <div className="grid gap-3 sm:grid-cols-2">
        <Numeric label="Module width (mm)" value={config.module} min={.16} max={2} step={.01} onChange={(module) => patch({ module })} />
        <Numeric label="Bar height or maximum QR size (mm)" value={config.bars} min={4} max={180} onChange={(bars) => patch({ bars })} />
        <Numeric label="Minimum quiet zone (modules, 0 for automatic)" value={config.quiet} max={40} step={1} onChange={(quiet) => patch({ quiet })} />
        <Numeric label="Font size (mm)" value={config.font} min={1.6} max={12} onChange={(font) => patch({ font })} />
        <Numeric label="Element spacing (mm)" value={config.spacing} max={6} onChange={(spacing) => patch({ spacing })} />
        <SelectField label="Text alignment" value={config.alignment} choices={choices(["Left", "Center", "Right"] as const)} onChange={(alignment) => patch({ alignment })} />
        <SelectField label="Symbol placement" value={config.placement} choices={choices(["Top", "Bottom"] as const)} onChange={(placement) => patch({ placement })} />
        <label className="grid gap-1 text-sm font-medium">Foreground colour<input className={fieldClass} type="color" value={config.foreground} onChange={(event) => patch({ foreground: event.target.value })} /></label>
        <label className="grid gap-1 text-sm font-medium">Background colour<input className={fieldClass} type="color" value={config.background} onChange={(event) => patch({ background: event.target.value })} /></label>
      </div>
      <div className="flex flex-wrap gap-x-4">
        <CheckField label="Primary barcode" checked={config.symbol} onChange={(symbol) => patch({ symbol })} />
        <CheckField label="Additional QR code" checked={config.qr} onChange={(qr) => patch({ qr })} />
        <CheckField label="Human-readable barcode value" checked={config.human} onChange={(human) => patch({ human })} />
        <CheckField label="Bold title and price" checked={config.bold} onChange={(bold) => patch({ bold })} />
        <CheckField label="Company logo" checked={config.logo} onChange={(logo) => patch({ logo })} />
        {Object.entries(labelFields).map(([key, label]) => <CheckField key={key} label={`Show ${label.toLowerCase()}`} checked={config.visible.includes(key as keyof typeof labelFields)}
          onChange={(enabled) => { const field = key as keyof typeof labelFields; patch({ visible: enabled ? [...config.visible, field] : config.visible.filter((entry) => entry !== field) }); }} />)}
      </div>
      {config.logo && <ArtField label="Label logo" value={logo} onChange={onLogo} />}
      <p className={hintClass}>The studio keeps the symbol’s proportions and quiet zones. A barcode image does not register a GTIN or assign a GS1 product identifier.</p>
    </Section>
  </>;
}

function PrintOptions({ value, onChange, plan }: { value: SheetConfig; onChange: (value: SheetConfig) => void; plan?: ReturnType<typeof planSheet> }) {
  const single = value.kind === "Single label" || value.kind === "Continuous roll";
  const numeric = (key: Exclude<keyof SheetConfig, "kind">, label: string, step = .1) => <Numeric label={label} value={value[key]} step={step} onChange={(next) => onChange({ ...value, [key]: next })} />;
  return <Section title="Paper, margins and positioning">
    <div className="grid gap-3 sm:grid-cols-2">
      <SelectField label="Print page size" value={value.kind} choices={choices(sheetKinds)} onChange={(kind) => onChange({ ...value, kind })} />
      {value.kind === "Custom" && <>{numeric("width", "Page width (mm)")}{numeric("height", "Page height (mm)")}</>}
      {!single && <>
        {numeric("margin", "Page margins (mm)")}{numeric("gapX", "Horizontal gap (mm)")}{numeric("gapY", "Vertical gap (mm)")}
        {numeric("columns", "Columns (0 for automatic)", 1)}{numeric("rows", "Rows (0 for automatic)", 1)}{numeric("start", "Starting position", 1)}
      </>}
    </div>
    {plan && <p role="status" className={hintClass}>{plan.columns} columns × {plan.rows} rows · {plan.capacity} labels per sheet · {plan.labels} labels on {plan.pages} {plan.pages === 1 ? "page" : "pages"}{plan.skipped ? ` · ${plan.skipped} used positions skipped` : ""} · {plan.unused} empty positions left on the last page</p>}
    <p className={hintClass}>Print at Actual size or 100%. Select matching media in the printer settings. Single and continuous roll output uses one label-sized PDF page per copy. Scan a printed proof before using a batch.</p>
  </Section>;
}

function ProductFields({ product, onChange, config }: { product: Product; onChange: (product: Product) => void; config: LabelConfig }) {
  const fields: [Exclude<keyof Product, "format" | "currency">, string, string?][] = [
    ["value", "Barcode value"], ["name", "Product name"], ["sku", "SKU"], ["price", "Selling price"], ["mrp", "MRP"],
    ["batch", "Batch number"], ["made", "Manufacturing date", "date"], ["expires", "Expiry date", "date"], ["description", "Description"], ["custom", "Custom text"], ["copies", "Copies"],
  ];
  if (config.qr) fields.push(["qr", "Additional QR value"]);
  return <div className="grid gap-3 sm:grid-cols-2">
    {fields.map(([key, label, type]) => <TextField key={key} label={label} value={product[key]} type={type} max={key === "value" || key === "qr" ? 800 : 160} onChange={(value) => onChange({ ...product, [key]: value })} />)}
    <SelectField label="Product currency" value={product.currency} choices={choices(currencies)} onChange={(currency) => onChange({ ...product, currency })} />
  </div>;
}

export default function BarcodePage() {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [config, setConfig] = useState(baseLabel);
  const [product, setProduct] = useState(blankProduct);
  const [logo, setLogo] = useState("");
  const [sheet, setSheet] = useState(baseSheet);
  const [input, setInput] = useState<ImportedTable>();
  const [sheetIndex, setSheetIndex] = useState(0);
  const [header, setHeader] = useState(0);
  const [mapping, setMapping] = useState<Mapping>({});
  const [manual, setManual] = useState<Product[]>([]);
  const [manualOpen, setManualOpen] = useState(false);
  const [batch, setBatch] = useState<LabelOutcome[]>([]);
  const [active, setActive] = useState("");
  const [proof, setProof] = useState<{ label: Label; url: string }>();
  const [single, setSingle] = useState<LabelOutcome>();
  const [format, setFormat] = useState<typeof formats[number][0]>("pdf");
  const [dpi, setDpi] = useState("300");
  const [filename, setFilename] = useState("product-labels");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();
  const [exportErrors, setExportErrors] = useState<{ row: number; error: string }[]>([]);
  const controller = useRef<AbortController>(null);
  const output = useFileResult();
  const sample = useFileResult();
  const data = useMemo(() => input && makeDataset(input.sheets[sheetIndex].rows, header), [input, sheetIndex, header]);
  const outcomes = useMemo(() => mode === "single" ? single ? [single] : [] : batch, [mode, single, batch]);
  const valid = useMemo(() => outcomes.flatMap((row) => row.label ? [row] : []), [outcomes]);
  const selected = valid.find(({ row }) => String(row) === active) ?? valid[0];
  const label = selected?.label;
  const copies = valid.reduce((sum, row) => sum + row.label!.copies, 0);
  let plan: ReturnType<typeof planSheet> | undefined;
  let sheetIssue = "";
  if (label) {
    try { plan = planSheet(label, sheet, copies); } catch (reason) { sheetIssue = (reason as Error).message; }
  }

  useEffect(() => {
    if (mode !== "single" || !(config.symbol ? product.value.trim() : (product.qr || product.value).trim())) return;
    let stopped = false;
    const timer = setTimeout(() => {
      const source = { row: 1, name: product.name, sku: product.sku };
      void makeLabel(product, config, logo).then((label) => {
        if (!stopped) setSingle({ ...source, label });
      }).catch((cause: Error) => { if (!stopped) setSingle({ ...source, error: cause.message }); });
    }, 200);
    return () => { stopped = true; clearTimeout(timer); };
  }, [config, logo, mode, product]);

  useEffect(() => {
    if (!label) return;
    let stopped = false;
    let url = "";
    void import("@/src/components/tools/processors/business/label-export").then(({ labelSvg }) => {
      if (stopped) return;
      url = URL.createObjectURL(new Blob([labelSvg(label)], { type: "image/svg+xml" }));
      setProof({ label, url });
    });
    return () => { stopped = true; if (url) URL.revokeObjectURL(url); };
  }, [label]);
  useEffect(() => () => controller.current?.abort(), []);

  function clearExport() { controller.current?.abort(); output.clear(); setFile(undefined); setProgress(""); setError(""); }
  function clearLabels() { clearExport(); setSingle(undefined); setBatch([]); setActive(""); setExportErrors([]); }
  function updateFrom(source: ImportedTable, index: number, row: number) {
    clearLabels(); setInput(source); setSheetIndex(index); setHeader(row);
    const headings = makeDataset(source.sheets[index].rows, row).headers;
    const normalized = headings.map((name) => name.trim().toLowerCase().replace(/[ -]+/g, "_"));
    setMapping(Object.fromEntries(productColumns.map((column) => [column, String(normalized.indexOf(column))])));
  }
  async function processBatch() {
    if (processing) return;
    clearLabels();
    const job = new AbortController();
    controller.current = job;
    setProcessing(true);
    try {
      const settings = config;
      if (data && data.rows.length && Number(mapping.barcode_value ?? -1) < 0) throw new Error("Map the barcode value column before generating labels.");
      const records: Entry[] = [
        ...(data?.rows.map(({ id, cells }) => {
          const row = { ...blankProduct };
          for (const column of productColumns) {
            const index = Number(mapping[column] ?? -1);
            if (index >= 0 && cells[index] !== "") row[columnsToFields[column]] = cells[index] ?? "";
          }
          return { row: id, product: row };
        }) ?? []),
        ...manual.map((item, index) => ({ row: (data?.rows.at(-1)?.id ?? 0) + index + 1, product: item })),
      ];
      if (!records.length || records.length > maxBatch) throw new Error("Prepare 1–250 products per batch.");
      const results: LabelOutcome[] = [];
      for (const [index, entry] of records.entries()) {
        job.signal.throwIfAborted();
        const result = { row: entry.row, name: entry.product.name, sku: entry.product.sku };
        try { results.push({ ...result, label: await makeLabel(entry.product, settings, logo) }); }
        catch (cause) { results.push({ ...result, error: (cause as Error).message }); }
        if (index % 8 === 0) {
          setProgress(`Validated ${index + 1} of ${records.length} rows.`);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      job.signal.throwIfAborted();
      // Duplicate SKUs or barcode values are allowed but flagged, because they usually indicate a catalogue error.
      for (const [key, pick] of [["SKU", (row: LabelOutcome) => row.sku.trim()], ["barcode value", (row: LabelOutcome) => row.label?.value ?? ""]] as const) {
        const seen = new Map<string, number[]>();
        for (const row of results) { const value = pick(row); if (value && row.label) seen.set(value, [...(seen.get(value) ?? []), row.row]); }
        for (const row of results) {
          const others = (seen.get(pick(row)) ?? []).filter((other) => other !== row.row);
          if (row.label && others.length) row.label = { ...row.label, warnings: [...row.label.warnings, `Duplicate ${key} also on row ${others.slice(0, 5).join(", ")}${others.length > 5 ? "…" : ""}.`] };
        }
      }
      setBatch(results);
      setProgress(`${results.filter((row) => row.label).length} labels ready from ${results.length} records.`);
    } catch (cause) { if (!job.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not validate the products."); }
    finally { if (controller.current === job) { controller.current = null; setProcessing(false); } }
  }
  async function exportFile() {
    if (processing || !outcomes.length) return;
    clearExport(); setProcessing(true);
    const job = new AbortController();
    controller.current = job;
    try {
      const { labelsPdf, labelPng, labelSvg, labelsZip } = await import("@/src/components/tools/processors/business/label-export");
      let blob: Blob, ext: string;
      if (format === "report") {
        ext = "csv";
        blob = new Blob([encodeDelimited([["Row", "Product", "SKU", "Value", "Format", "Status", "Copies", "Warnings"],
          ...outcomes.map((row) => [row.row, row.name, row.sku, row.label?.value ?? "", row.label?.format ?? "",
            row.error ?? exportErrors.find((item) => item.row === row.row)?.error ?? "Ready", row.label?.copies ?? "", row.label?.warnings.join(" ") ?? ""]),
        ])], { type: "text/csv;charset=utf-8" });
      } else if (format === "pdf") {
        ext = "pdf";
        const generated = await labelsPdf(valid.map((row) => row.label!), sheet);
        job.signal.throwIfAborted();
        const preview = new File([Uint8Array.from(generated.bytes)], safeFilename(filename, ext), { type: "application/pdf" });
        setFile(preview);
        blob = preview;
        setProgress(`${generated.pages} pages ready.`);
      } else if (format === "png-zip" || format === "svg-zip") {
        ext = "zip";
        const zip = await labelsZip(outcomes, format === "png-zip" ? "png" : "svg", Number(dpi), safeFilename,
          (done, total) => setProgress(`Prepared ${done} of ${total} labels.`), job.signal);
        setExportErrors(zip.failures);
        setProgress(`${zip.exported} files ready. ${zip.failures.length} export failures.`);
        blob = zip.blob;
      } else {
        if (!label) throw new Error("Choose a valid label to export.");
        ext = format;
        blob = format === "png" ? await labelPng(label, Number(dpi)) : new Blob([labelSvg(label)], { type: "image/svg+xml" });
      }
      job.signal.throwIfAborted();
      output.ready(blob, safeFilename(filename, ext));
    } catch (cause) { if (!job.signal.aborted) setError((cause as Error).message); }
    finally { if (controller.current === job) { controller.current = null; setProcessing(false); } }
  }

  return <ToolPageLayout tool={metadata} workspaceContent={<div className="grid gap-4">
    <Tabs label="Label mode" value={mode} tabs={[["single", "Single label"], ["bulk", "Bulk labels"]]} onChange={(value) => { setMode(value); clearLabels(); }} />
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="grid min-w-0 gap-4">
        {mode === "single" ? <section className={cardClass} aria-label="Product details"><ProductFields config={config} product={product} onChange={(value) => { setProduct(value); clearLabels(); }} /></section> :
          <section className={cardClass} aria-label="Bulk product import">
            <TableImporter label="Choose catalogue file" onImport={(source) => updateFrom(source, 0, 0)} />
            <div className="flex flex-wrap gap-2">
              <button className={buttonClass} type="button" onClick={() => sample.ready(new Blob([encodeDelimited(sampleRows)], { type: "text/csv;charset=utf-8" }), "barcode-import-template.csv")}>Prepare sample CSV</button>
              <button className={buttonClass} type="button" onClick={() => void import("@/src/components/tools/processors/tabular/xlsx").then(({ writeXlsx }) => writeXlsx(sampleRows)).then((blob) => sample.ready(blob, "barcode-import-template.xlsx")).catch((cause: Error) => setError(cause.message))}>Prepare sample XLSX</button>
              <DownloadLink result={sample.result} label={`Download ${sample.result?.name.endsWith(".xlsx") ? "sample XLSX" : "sample CSV"}`} />
            </div>
            {input && data && <>
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField label="Catalogue worksheet" value={String(sheetIndex)} choices={input.sheets.map(({ name }, i) => [String(i), name])} onChange={(value) => updateFrom(input, Number(value), 0)} />
                <SelectField label="Catalogue header row" value={String(header)} choices={[["-1", "No header"], ...input.sheets[sheetIndex].rows.slice(0, 100).map((_, i) => [String(i), `Row ${i + 1}`] as const)]} onChange={(value) => updateFrom(input, sheetIndex, Number(value))} />
              </div>
              <Section title="Column mapping" open>
                <div className="grid gap-3 sm:grid-cols-2">
                  {productColumns.map((key) => <SelectField key={key} label={key.replaceAll("_", " ")} value={mapping[key] ?? "-1"}
                    choices={[["-1", "Skip column"], ...data.headers.map((title, i) => [String(i), title] as const)]}
                    onChange={(value) => { clearLabels(); setMapping({ ...mapping, [key]: value }); }} />)}
                </div>
              </Section>
              <p className={hintClass}>{data.rows.length} imported records · up to {maxBatch} products per batch.</p>
              <DataTable label="Catalogue import preview" headers={data.headers} rows={data.rows.slice(0, 5)} />
              <button className={buttonClass} type="button" onClick={() => { setInput(undefined); clearLabels(); }}>Remove imported catalogue</button>
            </>}
            <button className={buttonClass} type="button" onClick={() => setManualOpen(!manualOpen)} aria-expanded={manualOpen}>Manual product entry</button>
            {manualOpen && <>
              <ProductFields config={config} product={product} onChange={setProduct} />
              <button className={buttonClass} type="button" disabled={manual.length >= maxBatch} onClick={() => { setManual([...manual, { ...product }]); setProduct(blankProduct); clearLabels(); }}>Add product to batch</button>
              <ul className="grid gap-2">{manual.map((item, index) => <li key={index} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{item.name || item.sku || item.value || `Product ${index + 1}`}</span>
                <button className={buttonClass} type="button" onClick={() => { setManual(manual.filter((_, i) => i !== index)); clearLabels(); }}>Remove product {index + 1}</button>
              </li>)}</ul>
            </>}
            <button className={primaryClass} type="button" disabled={processing || (!data?.rows.length && !manual.length)} onClick={() => void processBatch()}>Validate and generate labels</button>
            {batch.length > 0 && <DataTable label="Product validation results" headers={["Product", "SKU", "Status", "Warnings"]} rows={batch.map((row) => ({
              id: row.row, cells: [row.name, row.sku, row.error ?? exportErrors.find((error) => error.row === row.row)?.error ?? "Ready", row.label?.warnings.join(" ") ?? ""],
            }))} />}
          </section>}
        <Designer config={config} logo={logo} onChange={(value) => { setConfig(value); clearLabels(); }} onLogo={(value) => { setLogo(value); clearLabels(); }} />
        <PrintOptions value={sheet} onChange={(value) => { setSheet(value); clearExport(); }} plan={plan} />
        <LocalPresets title="Label preset" storageKey="iusedaily.label-presets.v1" value={config} schema={labelSchema} onLoad={(value) => { setConfig(value); clearLabels(); }}
          note="Presets include label design settings. Catalogue records, barcode values and logos stay out of preset files." />
      </div>
      <aside className="grid min-w-0 gap-3 lg:sticky lg:top-20" aria-label="Label preview and download">
        <section className={cardClass}>
          <h2 className="font-semibold">Label preview</h2>
          {valid.length > 1 && <SelectField label="Preview product" value={String(selected?.row ?? "")}
            choices={valid.map((row) => [String(row.row), row.name || row.sku || `Row ${row.row}`])}
            onChange={(value) => { setActive(value); clearExport(); }} />}
          {label && proof?.label === label && <div className="grid justify-items-center gap-2 rounded-xl bg-muted p-3">
            {/* The object URL refers to an SVG generated from validated, escaped label data. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="max-h-[28rem] w-auto max-w-full border bg-white shadow-sm" alt={`${label.format} label encoding ${label.value}`} src={proof.url} />
            <p className={hintClass}>{label.width.toFixed(2)} × {label.height.toFixed(2)} mm · {label.format} · {label.module.toFixed(3)} mm module</p>
          </div>}
          {!label && <p className={hintClass} role="status">{mode === "single" ? single?.error ?? "Enter a barcode value to preview the label." : "Generate a batch to preview valid labels."}</p>}
          {label?.warnings.map((warning, index) => <p className={hintClass} key={index}>{warning}</p>)}
        </section>
        <section className={cardClass} aria-label="Export labels">
          <SelectField label="Export format" value={format} choices={formats} onChange={(value) => { setFormat(value); clearExport(); }} />
          {(format === "png" || format === "png-zip") && <SelectField label="PNG resolution" value={dpi} choices={[["150", "150 DPI"], ["203", "203 DPI"], ["300", "300 DPI"], ["600", "600 DPI"]]} onChange={(value) => { setDpi(value); clearExport(); }} />}
          <TextField label="Output filename" value={filename} onChange={(value) => { setFilename(value); clearExport(); }} />
          {format === "pdf" && sheetIssue && <p role="alert" className={hintClass}>{sheetIssue}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={primaryClass} type="button" disabled={processing || !outcomes.length || (format !== "report" && !valid.length) || (format === "pdf" && !plan)} onClick={() => void exportFile()}>Prepare export</button>
            {processing && <button className={buttonClass} type="button" onClick={() => { controller.current?.abort(); setProgress("Cancelled."); }}>Cancel processing</button>}
            <DownloadLink result={output.result} />
            {file && output.result && <a className={buttonClass} href={output.result.url} target="_blank" rel="noopener noreferrer">Open print preview</a>}
          </div>
          {progress && <p role="status" className={hintClass}>{progress}</p>}
          {error && <p role="alert" className={hintClass}>{error}</p>}
        </section>
        {file && <div className={cardClass}><PdfPreview file={file} /></div>}
      </aside>
    </div>
  </div>} />;
}
