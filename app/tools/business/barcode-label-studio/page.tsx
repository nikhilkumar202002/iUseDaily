"use client";

import { analyticsFileFormat, beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter, AlignLeft, AlignRight, Barcode, Download, FileSpreadsheet, Gem, Package, Plus, QrCode, ShoppingCart, Tag, Trash2, Truck, Warehouse, type LucideIcon,
} from "lucide-react";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { sampleLabelRows } from "@/app/config/business-samples";
import { ArtField } from "@/app/components/tools/business/art-field";
import { buttonClass, CheckField, DownloadLink, fieldClass, primaryClass, safeFilename, SelectField, TextField, useFileResult } from "@/app/components/tools/business/controls";
import { DataTable } from "@/app/components/tools/business/data-table";
import { LocalPresets } from "@/app/components/tools/business/local-presets";
import { PdfPreview } from "@/app/components/tools/business/pdf-preview";
import { ChoiceCards, FormSection, IconButton, MoreOptions, Notice, Pills, Segmented, ToggleChips } from "@/app/components/tools/business/studio-ui";
import { TableImporter, type ImportedTable } from "@/app/components/tools/business/table-importer";
import {
  barcodeFormats, baseLabel, baseSheet, blankProduct, dimensionPresets, labelFields, labelSchema, labelTemplate, labelTemplates, makeLabel, planSheet, productColumns,
  validateBarcode, type BarcodeFormat, type Label, type LabelConfig, type Product, type SheetConfig,
} from "@/src/components/tools/processors/business/barcode";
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
const columnNames: Record<typeof productColumns[number], string> = {
  product_name: "Product name", sku: "SKU", barcode_value: "Barcode value", barcode_type: "Barcode type", price: "Selling price", mrp: "MRP",
  currency: "Currency", batch_number: "Batch number", manufacturing_date: "Manufacturing date", expiry_date: "Expiry date", copies: "Copies",
};
type Mapping = Partial<Record<typeof productColumns[number], string>>;
type Entry = { row: number; product: Product };
type Output = "pdf" | "png" | "svg" | "report";
const sampleRows = [
  [...productColumns],
  ["Sample tea 250 g", "SKU-001", "SKU-001", "Code 128", "4.99", "5.99", "USD", "B01", "2026-01-15", "2027-01-15", "2"],
  ["Sample coffee 500 g", "SKU-002", "4006381333931", "EAN-13", "9.50", "", "USD", "B02", "", "", "1"],
  ["Shelf A1 asset", "ASSET-0007", "ASSET-0007", "QR Code", "", "", "", "", "", "", "1"],
];
const formatHelp: Record<BarcodeFormat, string> = {
  "Code 128": "Letters, digits and symbols. A good choice for internal SKUs and inventory.",
  "Code 39": "Uppercase letters, digits and - . $ / + % for older industrial scanners.",
  "EAN-13": "13 digits including a check digit, for retail products. Use the GTIN assigned to your product.",
  "EAN-8": "8 digits including a check digit, for small retail packages.",
  "UPC-A": "12 digits including a check digit, for retail products in the US and Canada.",
  "ITF-14": "14 digits including a check digit, for cartons and outer cases.",
  "QR Code": "Text or a link up to 800 bytes. Readable by phone cameras.",
};
const gtin = new Set<BarcodeFormat>(["EAN-13", "EAN-8", "UPC-A", "ITF-14"]);
const templateIcons: Record<LabelConfig["template"], LucideIcon> = {
  "Retail price": Tag, "Supermarket shelf": ShoppingCart, "Jewellery tag": Gem, "Warehouse inventory": Warehouse,
  "Asset tracking": QrCode, "Product packaging": Package, "Shipping reference": Truck,
};

function NumberField({ label, value, onChange, min = 0, max = 1500, step = .1, hint }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; hint?: string }) {
  return <label className="grid min-w-0 content-start gap-1 text-sm font-medium">{label}
    <input type="number" className={fieldClass} value={value} min={min} max={max} step={step} onChange={(event) => onChange(Number(event.target.value))} />
    {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
  </label>;
}

/** Page-one sheet map. Click a position to start printing there. */
function SheetMap({ plan, sheet, label, onStart }: { plan: ReturnType<typeof planSheet>; sheet: SheetConfig; label: Pick<Label, "width" | "height">; onStart: (start: number) => void }) {
  if (plan.capacity > 240) return <p className="text-sm text-muted-foreground">{plan.capacity} positions per sheet. Enter the starting position below.</p>;
  const firstPage = Math.min(plan.capacity - plan.skipped, plan.labels);
  return <div className="grid gap-2">
    <p className="text-sm font-medium" id="sheet-map">Sheet layout · click a position to start there</p>
    <div aria-labelledby="sheet-map" role="group" className="relative mx-auto w-full max-w-56 rounded-md bg-white shadow-md ring-1 ring-black/10" style={{ aspectRatio: `${plan.width} / ${plan.height}` }}>
      {Array.from({ length: plan.capacity }, (_, n) => {
        const col = n % plan.columns, row = Math.floor(n / plan.columns);
        const state = n < plan.skipped ? "used" : n < plan.skipped + firstPage ? "label" : "empty";
        return <button key={n} type="button" onClick={() => onStart(n + 1)} aria-label={`Position ${n + 1}: ${state === "used" ? "already used, skipped" : state === "label" ? "will print" : "left empty"}`}
          aria-pressed={n + 1 === sheet.start}
          className={`absolute rounded-[2px] focus-visible:outline-2 focus-visible:outline-primary ${state === "label" ? "bg-primary/80 hover:bg-primary" : state === "used" ? "bg-slate-300 [background-image:repeating-linear-gradient(45deg,transparent_0_3px,rgba(0,0,0,.12)_3px_5px)]" : "bg-slate-100 ring-1 ring-slate-300 hover:bg-primary/20"}`}
          style={{
            left: `${(sheet.margin + col * (label.width + sheet.gapX)) / plan.width * 100}%`, top: `${(sheet.margin + row * (label.height + sheet.gapY)) / plan.height * 100}%`,
            width: `${label.width / plan.width * 100}%`, height: `${label.height / plan.height * 100}%`,
          }} />;
      })}
    </div>
    <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary/80" />Prints</span>
      <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-slate-300" />Already used</span>
      <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-slate-100 ring-1 ring-slate-300" />Empty</span>
    </p>
  </div>;
}

function ProductFields({ product, onChange, qr, idPrefix = "" }: { product: Product; onChange: (product: Product) => void; qr: boolean; idPrefix?: string }) {
  const set = (key: keyof Product) => (value: string) => onChange({ ...product, [key]: value });
  return <>
    <TextField label={`${idPrefix}Product name`} value={product.name} max={160} placeholder="Sample tea 250 g" onChange={set("name")} />
    <TextField label={`${idPrefix}SKU`} value={product.sku} max={160} onChange={set("sku")} />
    <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
      <TextField label={`${idPrefix}Selling price`} value={product.price} inputMode="decimal" max={160} placeholder="0.00" onChange={set("price")} />
      <SelectField label={`${idPrefix}Currency`} value={product.currency} choices={choices(currencies)} onChange={set("currency")} />
    </div>
    <TextField label={`${idPrefix}MRP`} value={product.mrp} inputMode="decimal" max={160} placeholder="Optional maximum retail price" onChange={set("mrp")} />
    <TextField label={`${idPrefix}Copies`} value={product.copies} inputMode="numeric" max={3} onChange={set("copies")} hint="1 to 200 labels of this product." />
    <MoreOptions title="Batch, dates and extra text" count={[product.batch, product.made, product.expires, product.description, product.custom, product.qr].filter(Boolean).length}>
      <TextField label={`${idPrefix}Batch number`} value={product.batch} max={160} onChange={set("batch")} />
      <TextField label={`${idPrefix}Manufacturing date`} type="date" value={product.made} onChange={set("made")} />
      <TextField label={`${idPrefix}Expiry date`} type="date" value={product.expires} onChange={set("expires")} />
      <TextField label={`${idPrefix}Description`} value={product.description} max={160} onChange={set("description")} />
      <TextField label={`${idPrefix}Custom text`} value={product.custom} max={160} onChange={set("custom")} />
      {qr && <TextField label={`${idPrefix}Additional QR value`} value={product.qr} max={800} placeholder="Defaults to the SKU or barcode value" onChange={set("qr")} />}
    </MoreOptions>
  </>;
}

export default function BarcodePage() {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [config, setConfig] = useState(baseLabel);
  const [product, setProduct] = useState(blankProduct);
  const [draft, setDraft] = useState(blankProduct);
  const [logo, setLogo] = useState("");
  const [sheet, setSheet] = useState(baseSheet);
  const [units, setUnits] = useState<"mm" | "in">("mm");
  const [input, setInput] = useState<ImportedTable>();
  const [sheetIndex, setSheetIndex] = useState(0);
  const [header, setHeader] = useState(0);
  const [mapping, setMapping] = useState<Mapping>({});
  const [manual, setManual] = useState<Product[]>([]);
  const [batch, setBatch] = useState<LabelOutcome[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [active, setActive] = useState("");
  const [proof, setProof] = useState<{ label: Label; url: string }>();
  const [single, setSingle] = useState<LabelOutcome>();
  const [kind, setKind] = useState<Output>("pdf");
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
  const thermal = sheet.kind === "Single label" || sheet.kind === "Continuous roll";
  const format = kind === "png" || kind === "svg" ? (mode === "bulk" ? `${kind}-zip` as const : kind) : kind;
  let plan: ReturnType<typeof planSheet> | undefined;
  let sheetIssue = "";
  if (label) {
    try { plan = planSheet(label, sheet, copies); } catch (reason) { sheetIssue = (reason as Error).message; }
  }
  let valueStatus: { ok: boolean; text: string } | undefined;
  if (mode === "single" && config.symbol && product.value.trim()) {
    try {
      const verified = validateBarcode(product.value, config.format, config.check);
      valueStatus = { ok: true, text: verified !== product.value ? `Valid ${config.format}. Check digit added: ${verified}` : `Valid ${config.format}` };
    } catch (cause) { valueStatus = { ok: false, text: (cause as Error).message }; }
  }

  useEffect(() => {
    if (mode !== "single" || !(config.symbol ? product.value.trim() : (product.qr || product.value).trim())) return;
    let stopped = false;
    const timer = setTimeout(() => {
      const tracking = beginToolOperation("generate");
      const source = { row: 1, name: product.name, sku: product.sku };
      void makeLabel(product, config, logo).then((made) => {
        if (stopped) return;
        setSingle({ ...source, label: made });
        tracking.complete();
      }).catch((cause: Error) => {
        if (stopped) return;
        tracking.error();
        setSingle({ ...source, error: cause.message });
      });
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
  function patchConfig(value: Partial<LabelConfig>) { setConfig({ ...config, ...value }); clearLabels(); }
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
    const tracking = beginToolOperation("generate");
    try {
      if (data && data.rows.length && Number(mapping.barcode_value ?? -1) < 0) throw new Error("Choose which column holds the barcode value.");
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
        try { results.push({ ...result, label: await makeLabel(entry.product, config, logo) }); }
        catch (cause) { results.push({ ...result, error: (cause as Error).message }); }
        if (index % 8 === 0) {
          setProgress(`Checked ${index + 1} of ${records.length} products…`);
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
      const generated = results.filter((row) => row.label).length;
      if (generated === results.length) tracking.complete();
      else tracking.error(generated ? "partial_failure" : "processing_failed");
      setProgress(`${results.filter((row) => row.label).length} labels ready from ${results.length} records.`);
    } catch (cause) {
      if (!job.signal.aborted) {
        tracking.error();
        setError(cause instanceof Error ? cause.message : "Could not check the products.");
      }
    }
    finally { if (controller.current === job) { controller.current = null; setProcessing(false); } }
  }
  async function exportFile() {
    if (processing || !outcomes.length) return;
    clearExport(); setProcessing(true);
    const job = new AbortController();
    controller.current = job;
    const tracking = beginToolOperation("export");
    let partial = false;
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
        setProgress(`${generated.pages} ${generated.pages === 1 ? "page" : "pages"} ready.`);
      } else if (format === "png-zip" || format === "svg-zip") {
        ext = "zip";
        const zip = await labelsZip(outcomes, format === "png-zip" ? "png" : "svg", Number(dpi), safeFilename,
          (done, total) => setProgress(`Prepared ${done} of ${total} labels…`), job.signal);
        setExportErrors(zip.failures);
        partial = zip.failures.length > 0;
        setProgress(`${zip.exported} files ready${zip.failures.length ? `. ${zip.failures.length} could not be exported.` : "."}`);
        blob = zip.blob;
      } else {
        if (!label) throw new Error("Create a valid label first.");
        ext = format;
        blob = format === "png" ? await labelPng(label, Number(dpi)) : new Blob([labelSvg(label)], { type: "image/svg+xml" });
      }
      job.signal.throwIfAborted();
      output.ready(blob, safeFilename(filename, ext));
      if (partial) tracking.error("partial_failure");
      else tracking.complete(analyticsFileFormat(ext));
    } catch (cause) {
      if (!job.signal.aborted) {
        tracking.error();
        setError((cause as Error).message);
      }
    }
    finally { if (controller.current === job) { controller.current = null; setProcessing(false); } }
  }

  const scale = units === "mm" ? 1 : 25.4;
  const display = (value: number) => Number((value / scale).toFixed(units === "mm" ? 1 : 3));
  const size = dimensionPresets.find((preset) => preset === `${config.width} × ${config.height} mm`) ?? "Custom";
  const failed = batch.filter((row) => !row.label).length;
  const warned = batch.filter((row) => row.label?.warnings.length).length;
  const issueRows = batch.filter((row) => showAll || !row.label || row.label.warnings.length);
  const exportName = { pdf: "PDF", png: mode === "bulk" ? "PNG ZIP" : "PNG", svg: mode === "bulk" ? "SVG ZIP" : "SVG", report: "CSV report" }[kind];
  const canExport = !processing && outcomes.length > 0 && (kind === "report" || valid.length > 0) && (kind !== "pdf" || Boolean(plan));
  let number = 0;
  const next = () => ++number;

  const preview = <aside aria-label="Label preview" className="order-first grid min-w-0 content-start gap-3 lg:sticky lg:top-20 lg:order-last">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold">Preview</h2>
      {label && <span className="text-xs tabular-nums text-muted-foreground">{display(label.width)} × {display(label.height)} {units}</span>}
    </div>
    <div className="grid min-h-56 place-items-center rounded-2xl bg-muted/70 p-4 [background-image:radial-gradient(circle,rgba(0,0,0,.06)_1px,transparent_1px)] [background-size:14px_14px]">
      {label && proof?.label === label
        // eslint-disable-next-line @next/next/no-img-element -- object URL of an SVG generated from validated, escaped label data.
        ? <img className="max-h-80 w-auto max-w-full bg-white shadow-md ring-1 ring-black/10" alt={`${label.format} barcode label preview`} src={proof.url} />
        : <div className="grid justify-items-center gap-2 text-center text-sm text-muted-foreground">
          <Barcode aria-hidden="true" className="size-10 opacity-40" />
          <p role="status">{mode === "single" ? single?.error ?? "Enter a barcode value to see your label." : batch.length ? "No valid labels in this batch." : "Import products and check them to see labels."}</p>
        </div>}
    </div>
    {valid.length > 1 && <SelectField label="Preview product" value={String(selected?.row ?? "")}
      choices={valid.map((row) => [String(row.row), `${row.name || row.sku || "Row"} · row ${row.row}`])} onChange={(value) => { setActive(value); clearExport(); }} />}
    {label && <p className="text-xs text-muted-foreground">{label.format} · {label.module.toFixed(3)} mm module · {valid.length > 1 ? `${valid.length} products, ${copies} labels` : `${label.copies} ${label.copies === 1 ? "copy" : "copies"}`}</p>}
    {label?.warnings.map((warning, index) => <Notice key={index} tone="warn">{warning}</Notice>)}
    {label && <a href="#label-export" className="text-sm font-medium text-primary hover:underline dark:text-blue-300">Go to print and export ↓</a>}
  </aside>;

  return <ToolPageLayout tool={metadata} workspaceContent={<div className="grid min-w-0 gap-8">
    <Segmented label="Mode" hideLabel value={mode} options={[["single", "Single label", Tag], ["bulk", "Bulk from spreadsheet", FileSpreadsheet]]} onChange={(value) => { setMode(value); clearLabels(); }} />
    <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="grid min-w-0 gap-8">
        {mode === "single" ? <>
          <FormSection id="label-barcode" number={next()} title="Barcode" description="The value scanners will read.">
            <SelectField label="Barcode format" value={config.format} choices={choices(barcodeFormats)} onChange={(value) => patchConfig({ format: value })} />
            <p className="-mt-3 text-xs text-muted-foreground">{formatHelp[config.format]}</p>
            <TextField label="Barcode value" mono value={product.value} max={800} placeholder={config.format === "EAN-13" ? "4006381333931" : config.format === "QR Code" ? "https://example.com" : "SKU-0001"}
              onChange={(value) => { setProduct({ ...product, value }); clearLabels(); }} error={valueStatus && !valueStatus.ok ? valueStatus.text : undefined} />
            {valueStatus?.ok && <p className="-mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-300" role="status">✓ {valueStatus.text}</p>}
            {gtin.has(config.format) && <CheckField label="Calculate the check digit when it is missing" checked={config.check} onChange={(check) => patchConfig({ check })} />}
            {gtin.has(config.format) && <p className="-mt-3 text-xs text-muted-foreground">A barcode image does not register a GTIN. Use the identifier assigned to your product.</p>}
          </FormSection>
          <FormSection id="label-text" number={next()} title="Label text" description="Choose which of these appear on the label in Design.">
            <ProductFields product={product} qr={config.qr} onChange={(value) => { setProduct(value); clearLabels(); }} />
          </FormSection>
        </> : <FormSection id="label-import" number={next()} title="Products" description="Import a spreadsheet, map its columns, then check every row.">
          {!input && <>
            <TableImporter label="Choose product spreadsheet" onImport={(source) => updateFrom(source, 0, 0)}
              sample={{ label: "Load sample label spreadsheet", name: "sample-label-products.csv", csv: encodeDelimited(sampleLabelRows) }} />
            <p className="text-sm text-muted-foreground">The sample has two cleaned product rows and three label copies. Generate the labels, then check the PDF sheet and print one at Actual size.</p>
            <p className="text-sm text-muted-foreground">Need a starting point? Download a sample with every supported column:{" "}
              <button type="button" className="font-medium text-primary hover:underline dark:text-blue-300" onClick={() => sample.ready(new Blob([encodeDelimited(sampleRows)], { type: "text/csv;charset=utf-8" }), "barcode-import-template.csv")}>Prepare sample CSV</button>{" · "}
              <button type="button" className="font-medium text-primary hover:underline dark:text-blue-300" onClick={() => void import("@/src/components/tools/processors/tabular/xlsx").then(({ writeXlsx }) => writeXlsx(sampleRows)).then((blob) => sample.ready(blob, "barcode-import-template.xlsx")).catch((cause: Error) => setError(cause.message))}>Prepare sample XLSX</button>
            </p>
            <DownloadLink result={sample.result} label={`Download ${sample.result?.name.endsWith(".xlsx") ? "sample XLSX" : "sample CSV"}`} />
          </>}
          {input && data && <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <p className="min-w-0 text-sm"><span className="font-medium">{input.name}</span> <span className="text-muted-foreground">· {data.rows.length} rows</span></p>
              <button type="button" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-destructive" onClick={() => { setInput(undefined); clearLabels(); }}>
                <Trash2 aria-hidden="true" className="size-4" />Remove file</button>
            </div>
            {input.sheets.length > 1 && <SelectField label="Worksheet" value={String(sheetIndex)} choices={input.sheets.map(({ name }, i) => [String(i), name])} onChange={(value) => updateFrom(input, Number(value), 0)} />}
            <SelectField label="Header row" value={String(header)} choices={[["-1", "No header row"], ...input.sheets[sheetIndex].rows.slice(0, 100).map((row, i) => [String(i), `Row ${i + 1} · ${row.slice(0, 3).join(" | ").slice(0, 60)}`] as const)]} onChange={(value) => updateFrom(input, sheetIndex, Number(value))} />
            <fieldset className="grid gap-0">
              <legend className="mb-2 text-sm font-medium">Match your columns</legend>
              {productColumns.map((key) => <div key={key} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-3 border-b border-border py-2 last:border-b-0">
                <span className="text-sm">{columnNames[key]}{key === "barcode_value" && <span aria-hidden="true" className="text-destructive"> *</span>}</span>
                <SelectField label={`${columnNames[key]} column`} value={mapping[key] ?? "-1"} choices={[["-1", "Not used"], ...data.headers.map((title, i) => [String(i), title] as const)]}
                  onChange={(value) => { clearLabels(); setMapping({ ...mapping, [key]: value }); }} />
              </div>)}
            </fieldset>
            <MoreOptions title="Preview imported rows"><DataTable label="Imported rows" headers={data.headers} rows={data.rows.slice(0, 5)} /></MoreOptions>
          </>}
          <SelectField label="Default barcode format" value={config.format} choices={choices(barcodeFormats)} onChange={(value) => patchConfig({ format: value })} />
          <p className="-mt-3 text-xs text-muted-foreground">Used when the barcode type column is not mapped or is blank.</p>
          <MoreOptions title={`Add products by hand${manual.length ? ` (${manual.length} added)` : ""}`}>
            <TextField label="Manual barcode value" mono value={draft.value} max={800} onChange={(value) => setDraft({ ...draft, value })} />
            <ProductFields idPrefix="Manual " product={draft} qr={config.qr} onChange={setDraft} />
            <button className={`${buttonClass} justify-self-start`} type="button" disabled={manual.length >= maxBatch || !draft.value.trim()} onClick={() => { setManual([...manual, { ...draft }]); setDraft(blankProduct); clearLabels(); }}>
              <Plus aria-hidden="true" className="size-4" />Add product to batch</button>
            {manual.length > 0 && <ul className="grid">{manual.map((item, index) => <li key={index} className="flex items-center justify-between gap-2 border-b border-border py-1.5 text-sm last:border-b-0">
              <span className="min-w-0 truncate">{item.name || item.sku || item.value}</span>
              <IconButton label={`Remove product ${index + 1}`} icon={Trash2} tone="danger" onClick={() => { setManual(manual.filter((_, i) => i !== index)); clearLabels(); }} />
            </li>)}</ul>}
          </MoreOptions>
          <button className={`${primaryClass} justify-self-start`} type="button" disabled={processing || (!data?.rows.length && !manual.length)} onClick={() => void processBatch()}>Validate and generate labels</button>
          {batch.length > 0 && <div className="grid gap-3">
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm" role="status">
              <span><strong className="text-emerald-700 dark:text-emerald-300">{batch.length - failed}</strong> ready</span>
              <span><strong className={failed ? "text-destructive" : ""}>{failed}</strong> failed</span>
              <span><strong className={warned ? "text-amber-700 dark:text-amber-300" : ""}>{warned}</strong> with warnings</span>
            </p>
            {(failed > 0 || warned > 0 || showAll) && <DataTable label="Product check results" headers={["Product", "SKU", "Status", "Warnings"]} rows={issueRows.map((row) => ({
              id: row.row, cells: [row.name, row.sku, row.error ?? exportErrors.find((item) => item.row === row.row)?.error ?? "Ready", row.label?.warnings.join(" ") ?? ""],
            }))} />}
            <CheckField label="Show all rows, not only problems" checked={showAll} onChange={setShowAll} />
          </div>}
        </FormSection>}

        <FormSection id="label-design" number={next()} title="Label design" description="Template, size and what appears on the label.">
          <ChoiceCards label="Template" columns="sm:grid-cols-2" value={config.template} onChange={(template) => { setConfig(labelTemplate(template)); clearLabels(); }}
            options={labelTemplates.map((template) => { const preset = labelTemplate(template); return { id: template, title: template, icon: templateIcons[template], description: `${preset.width} × ${preset.height} mm · ${preset.format}` }; })} />
          <Pills label="Label size" value={size} options={dimensionPresets.map((preset) => [preset, preset] as const)} onChange={(preset) => {
            if (preset === "Custom") { if (size !== "Custom") patchConfig({ width: config.width + .1 }); return; }
            const [width, height] = (preset.match(/\d+/g) ?? []).map(Number);
            patchConfig({ width, height });
          }} />
          {size === "Custom" && <>
            <Segmented label="Units" value={units} options={[["mm", "Millimetres"], ["in", "Inches"]]} onChange={setUnits} />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label={`Width (${units})`} value={display(config.width)} min={10 / scale} max={320 / scale} step={units === "mm" ? .1 : .01} onChange={(width) => patchConfig({ width: width * scale })} />
              <NumberField label={`Height (${units})`} value={display(config.height)} min={10 / scale} max={420 / scale} step={units === "mm" ? .1 : .01} onChange={(height) => patchConfig({ height: height * scale })} />
            </div>
          </>}
          <ToggleChips label="Show on label" options={Object.entries(labelFields) as [keyof typeof labelFields, string][]} selected={config.visible}
            onToggle={(field, on) => patchConfig({ visible: on ? [...config.visible, field] : config.visible.filter((entry) => entry !== field) })}
            hint="Fields without a value are skipped automatically." />
          <fieldset className="grid gap-0.5">
            <legend className="mb-1 text-sm font-medium">Symbols</legend>
            <CheckField label="Barcode" checked={config.symbol} onChange={(symbol) => patchConfig({ symbol })} />
            <CheckField label="Barcode value printed under the bars" checked={config.human} onChange={(human) => patchConfig({ human })} />
            <CheckField label="Additional QR code" checked={config.qr} onChange={(qr) => patchConfig({ qr })} />
            <CheckField label="Company logo" checked={config.logo} onChange={(value) => patchConfig({ logo: value })} />
          </fieldset>
          {config.logo && <ArtField label="Label logo" value={logo} onChange={(value) => { setLogo(value); clearLabels(); }} />}
          <Segmented label="Text alignment" value={config.alignment} options={[["Left", "Left", AlignLeft], ["Center", "Center", AlignCenter], ["Right", "Right", AlignRight]]} onChange={(alignment) => patchConfig({ alignment })} />
          <Segmented label="Barcode position" value={config.placement} options={[["Bottom", "Below the text"], ["Top", "Above the text"]]} onChange={(placement) => patchConfig({ placement })} />
          <MoreOptions title="Fine-tune text, bars and colours">
            <CheckField label="Bold product name and price" checked={config.bold} onChange={(bold) => patchConfig({ bold })} />
            <NumberField label="Font size (mm)" value={config.font} min={1.6} max={12} onChange={(font) => patchConfig({ font })} />
            <NumberField label="Space between elements (mm)" value={config.spacing} max={6} onChange={(spacing) => patchConfig({ spacing })} />
            <NumberField label="Module width (mm)" value={config.module} min={.16} max={2} step={.01} onChange={(module) => patchConfig({ module })} hint="Width of the narrowest bar. Wider bars scan more reliably." />
            <NumberField label="Bar height or maximum QR size (mm)" value={config.bars} min={4} max={180} onChange={(bars) => patchConfig({ bars })} />
            <NumberField label="Minimum quiet zone (modules)" value={config.quiet} max={40} step={1} onChange={(quiet) => patchConfig({ quiet })} hint="0 uses the standard minimum for the format." />
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm font-medium">Bars and text<input className={`${fieldClass} p-1`} type="color" value={config.foreground} onChange={(event) => patchConfig({ foreground: event.target.value })} /></label>
              <label className="grid gap-1 text-sm font-medium">Background<input className={`${fieldClass} p-1`} type="color" value={config.background} onChange={(event) => patchConfig({ background: event.target.value })} /></label>
            </div>
            <p className="text-xs text-muted-foreground">Dark bars on a light background with at least 4.5:1 contrast are required.</p>
          </MoreOptions>
          <MoreOptions title="Saved label presets">
            <LocalPresets plain title="Label preset" storageKey="iusedaily.label-presets.v1" value={config} schema={labelSchema} onLoad={(value) => { setConfig(value); clearLabels(); }}
              note="Presets save design settings only. Product data, barcode values and logos are not saved." />
          </MoreOptions>
        </FormSection>

        <FormSection id="label-export" number={next()} title="Print and export" description="Vector PDF is best for printing. Print at 100% or Actual size.">
          <Pills label="Output" value={kind} onChange={(value) => { setKind(value); clearExport(); }} options={[
            ["pdf", "Printable PDF"], ["png", mode === "bulk" ? "PNG images (ZIP)" : "PNG image"], ["svg", mode === "bulk" ? "SVG files (ZIP)" : "SVG vector"],
            ...(mode === "bulk" ? [["report", "CSV report"] as const] : []),
          ]} />
          {kind === "pdf" && <>
            <Segmented label="Print on" value={thermal ? "thermal" : "sheet"} options={[["sheet", "Label sheets (A4, Letter)"], ["thermal", "Thermal label printer"]]}
              onChange={(value) => { setSheet({ ...sheet, kind: value === "thermal" ? "Single label" : "A4" }); clearExport(); }} />
            {thermal ? <>
              <Segmented label="Thermal layout" value={sheet.kind === "Continuous roll" ? "Continuous roll" : "Single label"} options={[["Single label", "One label per page"], ["Continuous roll", "Continuous roll"]]}
                onChange={(value) => { setSheet({ ...sheet, kind: value }); clearExport(); }} />
              <Notice>Each PDF page matches the label size. In the print dialog choose the same media size, turn off scaling (100% or Actual size) and remove printer margins.</Notice>
            </> : <>
              <Pills label="Paper" value={sheet.kind} options={[["A4", "A4"], ["US Letter", "US Letter"], ["A5", "A5"], ["Custom", "Custom"]]} onChange={(value) => { setSheet({ ...sheet, kind: value }); clearExport(); }} />
              {sheet.kind === "Custom" && <div className="grid grid-cols-2 gap-3">
                <NumberField label="Page width (mm)" value={sheet.width} onChange={(width) => { setSheet({ ...sheet, width }); clearExport(); }} />
                <NumberField label="Page height (mm)" value={sheet.height} onChange={(height) => { setSheet({ ...sheet, height }); clearExport(); }} />
              </div>}
              {plan && label && <SheetMap plan={plan} sheet={sheet} label={label} onStart={(start) => { setSheet({ ...sheet, start }); clearExport(); }} />}
              {plan && <p role="status" className="text-sm text-muted-foreground">{plan.columns} columns × {plan.rows} rows · {plan.capacity} labels per sheet · {plan.labels} labels on {plan.pages} {plan.pages === 1 ? "page" : "pages"}{plan.skipped ? ` · ${plan.skipped} used positions skipped` : ""} · {plan.unused} empty positions left on the last page</p>}
              <MoreOptions title="Margins, gaps and starting position">
                <NumberField label="Starting position" value={sheet.start} min={1} step={1} hint="Counted from the top left, across each row." onChange={(start) => { setSheet({ ...sheet, start }); clearExport(); }} />
                <NumberField label="Page margins (mm)" value={sheet.margin} onChange={(margin) => { setSheet({ ...sheet, margin }); clearExport(); }} />
                <div className="grid grid-cols-2 gap-3">
                  <NumberField label="Horizontal gap (mm)" value={sheet.gapX} onChange={(gapX) => { setSheet({ ...sheet, gapX }); clearExport(); }} />
                  <NumberField label="Vertical gap (mm)" value={sheet.gapY} onChange={(gapY) => { setSheet({ ...sheet, gapY }); clearExport(); }} />
                  <NumberField label="Columns" value={sheet.columns} step={1} hint="0 = as many as fit" onChange={(columns) => { setSheet({ ...sheet, columns }); clearExport(); }} />
                  <NumberField label="Rows" value={sheet.rows} step={1} hint="0 = as many as fit" onChange={(rows) => { setSheet({ ...sheet, rows }); clearExport(); }} />
                </div>
              </MoreOptions>
            </>}
            {sheetIssue && <Notice tone="error" role="alert">{sheetIssue}</Notice>}
          </>}
          {kind === "png" && <Segmented label="PNG resolution" value={dpi} options={[["150", "150 DPI"], ["203", "203 DPI"], ["300", "300 DPI"], ["600", "600 DPI"]]} onChange={(value) => { setDpi(value); clearExport(); }} />}
          <TextField label="File name" value={filename} max={60} onChange={(value) => { setFilename(value); clearExport(); }} />
          <div className="flex flex-wrap items-center gap-2">
            {output.result ? <DownloadLink result={output.result} label={`Download ${exportName}`} />
              : <button className={primaryClass} type="button" disabled={!canExport} onClick={() => void exportFile()}><Download aria-hidden="true" className="size-4" />{processing ? "Preparing…" : `Create ${exportName}`}</button>}
            {output.result && <button className={buttonClass} type="button" disabled={processing} onClick={() => void exportFile()}>Create again</button>}
            {file && output.result && <a className={buttonClass} href={output.result.url} target="_blank" rel="noopener noreferrer">Open to print</a>}
            {processing && <button className={buttonClass} type="button" onClick={() => { controller.current?.abort(); setProgress("Cancelled."); }}>Cancel</button>}
          </div>
          {!valid.length && kind !== "report" && <p className="text-sm text-muted-foreground">{mode === "single" ? "Enter a valid barcode value first." : "Validate your products first."}</p>}
          {progress && <p role="status" className="text-sm text-muted-foreground">{progress}</p>}
          {error && <Notice tone="error" role="alert">{error}</Notice>}
          {file && <PdfPreview file={file} />}
          <p className="text-xs text-muted-foreground">Scan a printed proof before printing a batch. Generic shipping-reference labels are not courier labels.</p>
        </FormSection>
      </div>
      {preview}
    </div>
  </div>} />;
}
