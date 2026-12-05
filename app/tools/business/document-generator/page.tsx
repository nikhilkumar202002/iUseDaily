"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { z } from "zod";
import {
  ArrowDown, ArrowUp, Calculator, ChevronDown, Copy, Download, FileClock, FileSpreadsheet, FileText, FolderOpen, Plus,
  Printer, Receipt, RotateCcw, ShoppingCart, Trash2, Truck, type LucideIcon,
} from "lucide-react";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { ArtField } from "@/app/components/tools/business/art-field";
import { buttonClass, CheckField, DownloadLink, primaryClass, safeFilename, SelectField, TextField, useFileResult } from "@/app/components/tools/business/controls";
import { LocalPresets } from "@/app/components/tools/business/local-presets";
import { PdfPreview } from "@/app/components/tools/business/pdf-preview";
import { ChoiceCards, IconButton, Modal, MoreOptions, Notice, Panel, Segmented, StepFooter, Stepper } from "@/app/components/tools/business/studio-ui";
import { TableImporter } from "@/app/components/tools/business/table-importer";
import {
  blankDocument, blankItem, calculateDocument, companySchema, currencies, documentFields, documentIssue, documentNumber, documentSchema, documentTypes,
  templates, type BusinessDocument, type DocumentItem,
} from "@/src/components/tools/processors/business/document";
import { metadata } from "./content";

const choices = <T extends string>(values: readonly T[]) => values.map((value) => [value, value] as const);
const packageSchema = z.object({ version: z.literal(1), document: documentSchema });
const amountPattern = /^\d{0,9}(?:\.\d{0,4})?$/;
const amountError = (value: string) => amountPattern.test(value) ? undefined : "Use digits and a decimal point, up to 4 decimals.";

type Doc = BusinessDocument;
type DocType = Doc["type"];
type Step = "details" | "parties" | "items" | "totals" | "design";

const typeInfo: Record<DocType, { icon: LucideIcon; hint: string }> = {
  Invoice: { icon: FileText, hint: "Request payment" },
  Quotation: { icon: FileText, hint: "Offer a price" },
  Estimate: { icon: Calculator, hint: "Approximate cost" },
  "Purchase order": { icon: ShoppingCart, hint: "Order from a supplier" },
  "Delivery note": { icon: Truck, hint: "Accompany goods" },
  "Payment receipt": { icon: Receipt, hint: "Confirm a payment" },
  "Proforma invoice": { icon: FileClock, hint: "Advance invoice" },
};
const swatches = ["#2563EB", "#0F766E", "#0891B2", "#7C3AED", "#BE123C", "#B45309", "#111827"];

function TemplateThumb({ template, color }: { template: Doc["style"]["template"]; color: string }) {
  return <span aria-hidden="true" className="grid h-16 w-12 shrink-0 content-start gap-1 rounded-md bg-white p-1.5 shadow-sm ring-1 ring-black/10">
    {template === "Modern" ? <span className="h-3 rounded-sm" style={{ background: color }} /> : <span className="h-1.5 w-7 rounded-sm bg-slate-700" />}
    {template === "Corporate" && <span className="h-px bg-slate-400" />}
    <span className="h-1 w-5 rounded-sm bg-slate-300" />
    <span className="mt-0.5 h-1.5 rounded-sm" style={{ background: template === "Corporate" ? color : "#e2e8f0" }} />
    <span className="h-1 rounded-sm bg-slate-200" /><span className="h-1 rounded-sm bg-slate-200" />
  </span>;
}

function Amount({ label, value, onChange, compact, hint }: { label: string; value: string; onChange: (value: string) => void; compact?: boolean; hint?: string }) {
  return <TextField label={label} value={value} onChange={onChange} inputMode="decimal" max={15} placeholder="0.00" compact={compact} hint={hint} error={amountError(value)} />;
}

function Totals({ totals, doc, compact }: { totals: ReturnType<typeof calculateDocument>; doc: Doc; compact?: boolean }) {
  const zero = BigInt(0);
  if (doc.type === "Delivery note") return null;
  const rows: [string, bigint][] = doc.type === "Payment receipt" ? [] : [
    [doc.accounting.pricing === "Inclusive" ? "Subtotal (tax inclusive)" : "Subtotal", totals.subtotal],
    ["Line discounts", -totals.lineDiscount], ["Document discount", -totals.documentDiscount],
    ...totals.taxTotals.map(([label, amount]): [string, bigint] => [label + (doc.accounting.pricing === "Inclusive" ? " (included)" : ""), amount]),
    ["Shipping and charges", totals.shipping], ["Rounding", totals.rounding],
  ];
  return <dl className={`grid gap-1.5 text-sm ${compact ? "" : "rounded-xl bg-muted/50 p-4"}`}>
    {!compact && rows.filter(([, value]) => value !== zero).map(([label, value]) => <div key={label} className="flex justify-between gap-3 text-muted-foreground">
      <dt>{label}</dt><dd className="tabular-nums">{totals.format(value)}</dd>
    </div>)}
    <div className={`flex items-baseline justify-between gap-3 ${compact ? "" : "mt-1 border-t border-border pt-2"}`}>
      <dt className="font-semibold">{doc.type === "Payment receipt" ? "Amount received" : "Grand total"}</dt>
      <dd className="text-lg font-semibold tabular-nums">{totals.format(totals.total)}</dd>
    </div>
    {doc.type !== "Payment receipt" && totals.payment !== zero && <div className="flex justify-between gap-3 text-muted-foreground">
      <dt>{totals.balance < zero ? "Credit balance" : "Balance due"}</dt><dd className="tabular-nums">{totals.format(totals.balance < zero ? -totals.balance : totals.balance)}</dd>
    </div>}
  </dl>;
}

function ItemRow({ item, index, count, delivery, total, onPatch, onMove, onDuplicate, onRemove }: {
  item: DocumentItem; index: number; count: number; delivery: boolean; total?: string;
  onPatch: (patch: Partial<DocumentItem>) => void; onMove: (target: number) => void; onDuplicate: () => void; onRemove: () => void;
}) {
  const [open, setOpen] = useState(Boolean(item.description || item.sku || item.discountMode !== "None"));
  const n = index + 1;
  return <li className="rounded-xl border border-border bg-background p-3">
    <div className="flex items-start gap-2">
      <span className="mt-7 w-5 shrink-0 text-center text-xs font-semibold text-muted-foreground" aria-hidden="true">{n}</span>
      <div className={`grid min-w-0 flex-1 gap-2 ${delivery ? "sm:grid-cols-[minmax(0,1fr)_5.5rem_6rem]" : "sm:grid-cols-[minmax(0,1fr)_5rem_7rem_4.5rem]"}`}>
        <TextField compact label={`Item ${n} name`} value={item.name} placeholder="Product or service" max={160} onChange={(name) => onPatch({ name })} error={!item.name.trim() ? "Required" : undefined} />
        <TextField compact label="Qty" value={item.quantity} inputMode="decimal" max={15} onChange={(quantity) => onPatch({ quantity })} error={!(Number(item.quantity) > 0) || amountError(item.quantity) ? "Above 0" : undefined} />
        {delivery ? <TextField compact label="Unit" value={item.unit} placeholder="pcs" max={160} onChange={(unit) => onPatch({ unit })} /> : <>
          <TextField compact label="Unit price" value={item.price} inputMode="decimal" max={15} placeholder="0.00" onChange={(price) => onPatch({ price })} error={amountError(item.price) && "Invalid"} />
          <TextField compact label="Tax %" value={item.tax} inputMode="decimal" max={15} placeholder="0" onChange={(tax) => onPatch({ tax })} error={amountError(item.tax) && "Invalid"} />
        </>}
      </div>
    </div>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-7">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
        <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />Description, code{delivery ? "" : ", unit and discount"}
      </button>
      <div className="flex items-center gap-1">
        {!delivery && total && <span className="mr-2 text-sm font-semibold tabular-nums" aria-label={`Item ${n} line total`}>{total}</span>}
        <IconButton label={`Move item ${n} up`} icon={ArrowUp} disabled={!index} onClick={() => onMove(index - 1)} />
        <IconButton label={`Move item ${n} down`} icon={ArrowDown} disabled={index === count - 1} onClick={() => onMove(index + 1)} />
        <IconButton label={`Duplicate item ${n}`} icon={Copy} disabled={count >= 100} onClick={onDuplicate} />
        <IconButton label={`Remove item ${n}`} icon={Trash2} tone="danger" onClick={onRemove} />
      </div>
    </div>
    {open && <div className="mt-3 grid gap-3 border-t border-border pl-7 pt-3 sm:grid-cols-2">
      <TextField compact className="sm:col-span-2" label="Description" multiline rows={2} max={1600} value={item.description} onChange={(description) => onPatch({ description })} />
      <TextField compact label="SKU or service code" value={item.sku} max={160} onChange={(sku) => onPatch({ sku })} />
      {!delivery && <TextField compact label="Unit" value={item.unit} placeholder="pcs, hrs, kg" max={160} onChange={(unit) => onPatch({ unit })} />}
      {!delivery && <div className="grid gap-2 sm:col-span-2 sm:grid-cols-[auto_minmax(0,10rem)] sm:items-end">
        <Segmented size="sm" label="Line discount" value={item.discountMode} options={[["None", "None"], ["Percent", "Percent %"], ["Fixed", "Fixed amount"]]} onChange={(discountMode) => onPatch({ discountMode })} />
        {item.discountMode !== "None" && <Amount compact label={item.discountMode === "Percent" ? "Discount %" : "Discount amount"} value={item.discount} onChange={(discount) => onPatch({ discount })} />}
      </div>}
    </div>}
  </li>;
}

export default function DocumentPage() {
  const [doc, setDoc] = useState(blankDocument);
  const [step, setStep] = useState<Step>("details");
  const [mode, setMode] = useState<"editor" | "preview">("editor");
  const [library, setLibrary] = useState(false);
  const [artifact, setArtifact] = useState<{ doc: Doc; file: File; url: string }>();
  const [fault, setFault] = useState<{ doc: Doc; message: string }>();
  const [status, setStatus] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const json = useFileResult();
  const fields = documentFields[doc.type];
  const receipt = doc.type === "Payment receipt", delivery = doc.type === "Delivery note";

  const issue = useMemo(() => {
    const error = documentIssue(doc);
    if (error) return error;
    try { calculateDocument(doc); return ""; } catch (cause) { return (cause as Error).message; }
  }, [doc]);
  const totals = useMemo(() => {
    try { return documentSchema.safeParse(doc).success ? calculateDocument(doc) : undefined; } catch { return undefined; }
  }, [doc]);
  const missing = useMemo(() => {
    const list: { text: string; step: Step }[] = [];
    if (!doc.company.name.trim()) list.push({ text: "Add your business name", step: "parties" });
    if (receipt) {
      if (!(Number(doc.receipt.amount) > 0)) list.push({ text: "Enter the amount received", step: "items" });
      if (!doc.receipt.paymentDate) list.push({ text: "Choose the payment date", step: "items" });
      if (!doc.receipt.method.trim()) list.push({ text: "Enter the payment method", step: "items" });
    } else {
      if (!doc.items.length) list.push({ text: "Add at least one item", step: "items" });
      else if (doc.items.some(({ name }) => !name.trim())) list.push({ text: "Name every item", step: "items" });
      if (doc.items.some(({ quantity }) => !(Number(quantity) > 0))) list.push({ text: "Give every item a quantity above zero", step: "items" });
    }
    return list;
  }, [doc, receipt]);
  const name = safeFilename([doc.type, documentNumber(doc)].filter(Boolean).join("-"), "pdf");

  useEffect(() => {
    if (issue) return;
    let cancelled = false;
    let url = "";
    const timer = setTimeout(() => {
      void import("@/src/components/tools/processors/business/document-pdf").then(({ renderDocument }) => renderDocument(doc)).then(({ bytes }) => {
        if (cancelled) return;
        const file = new File([Uint8Array.from(bytes)], name, { type: "application/pdf" });
        url = URL.createObjectURL(file);
        setArtifact({ doc, file, url });
      }).catch((error: Error) => { if (!cancelled) setFault({ doc, message: error.message }); });
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [doc, issue, name, revision]);

  const ready = artifact?.doc === doc ? artifact : undefined;
  function update(next: Doc) { setDoc(next); json.clear(); setStatus(""); }
  function patch<K extends "details" | "company" | "customer" | "accounting" | "receipt" | "style">(group: K, value: Partial<Doc[K]>) {
    update({ ...doc, [group]: { ...doc[group], ...value } });
  }
  function patchItem(index: number, value: Partial<DocumentItem>) {
    update({ ...doc, items: doc.items.map((item, i) => i === index ? { ...item, ...value } : item) });
  }
  async function readJson(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2 * 1024 ** 2) throw new Error("too large");
      update(packageSchema.parse(JSON.parse(await file.text())).document);
      setStatus("Editable document imported.");
    } catch { setStatus("Could not import this file. Choose a valid version 1 document JSON under 2 MiB."); }
  }

  const steps: { id: Step; title: string }[] = [
    { id: "details", title: "Details" }, { id: "parties", title: "Parties" },
    { id: "items", title: receipt ? "Payment" : "Items" }, { id: "totals", title: receipt || delivery ? "Notes" : "Totals" }, { id: "design", title: "Design" },
  ];
  const position = steps.findIndex(({ id }) => id === step);
  const go = (target: Step) => { setStep(target); setMode("editor"); };
  const done: Partial<Record<Step, boolean>> = {
    details: Boolean(doc.details.number || doc.details.issue),
    parties: Boolean(doc.company.name.trim() && (doc.customer.name.trim() || doc.customer.company.trim())),
    items: !missing.some((entry) => entry.step === "items"),
  };
  const footer = <StepFooter back={steps[position - 1]?.title} next={steps[position + 1] ? `Next: ${steps[position + 1].title}` : undefined}
    onBack={() => setStep(steps[position - 1].id)} onNext={() => setStep(steps[position + 1].id)} />;
  const counterpart = doc.type === "Purchase order" ? "Supplier" : "Bill to";
  const filledCompanyExtras = [doc.company.country, doc.company.website, doc.company.taxId, doc.company.registration].filter(Boolean).length;
  const filledCustomerExtras = [doc.customer.phone, doc.customer.taxId, doc.customer.contact].filter(Boolean).length;

  let editor: ReactNode;
  if (step === "details") editor = <Panel title={`${doc.type} details`} description="Number and dates printed at the top of the document.">
    <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <TextField label="Prefix" value={doc.details.prefix} max={20} placeholder="INV-" onChange={(prefix) => patch("details", { prefix })} />
      <TextField label="Document number" value={doc.details.number} max={160} placeholder="0001" onChange={(number) => patch("details", { number })}
        hint="Use your own sequence. Numbers are not checked for uniqueness or issued from a legal register." />
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField label="Issue date" type="date" value={doc.details.issue} onChange={(issue) => patch("details", { issue })} />
      {fields.due && <TextField label="Due date" type="date" value={doc.details.due} onChange={(due) => patch("details", { due })} />}
      {fields.valid && <TextField label="Validity date" type="date" value={doc.details.valid} onChange={(valid) => patch("details", { valid })} />}
    </div>
    <MoreOptions title="Reference numbers and custom heading" count={[doc.details.reference, doc.details.purchaseOrder, doc.details.heading].filter(Boolean).length}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Reference number" value={doc.details.reference} max={160} onChange={(reference) => patch("details", { reference })} />
        {fields.order && <TextField label="Purchase order reference" value={doc.details.purchaseOrder} max={160} onChange={(purchaseOrder) => patch("details", { purchaseOrder })} />}
        <TextField className="sm:col-span-2" label="Custom document heading" value={doc.details.heading} max={160} placeholder={doc.type} onChange={(heading) => patch("details", { heading })} hint="Replaces the document type at the top of the PDF." />
      </div>
    </MoreOptions>
  </Panel>;
  else if (step === "parties") editor = <div className="grid gap-6">
    <Panel title={doc.type === "Purchase order" ? "Buyer (your business)" : "Your business"} description="Shown as the sender."
      action={<button type="button" className="text-sm font-medium text-primary hover:underline dark:text-blue-300" onClick={() => setLibrary(true)}>Load saved profile</button>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Business name" required value={doc.company.name} max={160} onChange={(value) => patch("company", { name: value })} />
        <TextField label="Email" type="email" inputMode="email" value={doc.company.email} max={160} onChange={(email) => patch("company", { email })} />
        <TextField label="Phone" type="tel" inputMode="tel" value={doc.company.phone} max={160} onChange={(phone) => patch("company", { phone })} />
        <TextField className="sm:col-span-2" label="Address" multiline rows={2} value={doc.company.address} max={1600} onChange={(address) => patch("company", { address })} />
      </div>
      <MoreOptions title="Country, website and registration numbers" count={filledCompanyExtras}>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Country" value={doc.company.country} max={160} onChange={(country) => patch("company", { country })} />
          <TextField label="Website" value={doc.company.website} max={160} onChange={(website) => patch("company", { website })} />
          <TextField label="Tax registration number" value={doc.company.taxId} max={160} placeholder="GSTIN, VAT number" onChange={(taxId) => patch("company", { taxId })} />
          <TextField label="Company registration number" value={doc.company.registration} max={160} onChange={(registration) => patch("company", { registration })} />
        </div>
      </MoreOptions>
      <div className="grid gap-3 sm:grid-cols-2">
        <ArtField label="Logo" value={doc.company.logo} onChange={(logo) => patch("company", { logo })} hint="PNG, JPEG or WebP up to 2 MiB." />
        <ArtField label="Signature" value={doc.company.signature} onChange={(signature) => patch("company", { signature })} hint="Printed above “Authorized signature”." />
      </div>
    </Panel>
    <div className="border-t border-border" />
    <Panel title={counterpart} description={doc.type === "Purchase order" ? "The supplier you are ordering from." : "The customer receiving this document."}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Contact name" value={doc.customer.name} max={160} onChange={(value) => patch("customer", { name: value })} />
        <TextField label="Company" value={doc.customer.company} max={160} onChange={(company) => patch("customer", { company })} />
        <TextField className="sm:col-span-2" label="Email" type="email" inputMode="email" value={doc.customer.email} max={160} onChange={(email) => patch("customer", { email })} />
        <TextField className="sm:col-span-2" label="Billing address" multiline rows={2} value={doc.customer.billing} max={1600} onChange={(billing) => patch("customer", { billing })} />
        {fields.delivery && <div className="grid gap-1.5 sm:col-span-2">
          <TextField label="Shipping address" multiline rows={2} value={doc.customer.shipping} max={1600} placeholder="Leave blank if not needed" onChange={(shipping) => patch("customer", { shipping })} />
          <button type="button" disabled={!doc.customer.billing} className="justify-self-start rounded text-sm font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline dark:text-blue-300" onClick={() => patch("customer", { shipping: doc.customer.billing })}>Copy billing address to shipping</button>
        </div>}
      </div>
      <MoreOptions title="Phone, tax number and contact person" count={filledCustomerExtras}>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Customer phone" type="tel" inputMode="tel" value={doc.customer.phone} max={160} onChange={(phone) => patch("customer", { phone })} />
          <TextField label="Customer tax registration number" value={doc.customer.taxId} max={160} onChange={(taxId) => patch("customer", { taxId })} />
          <TextField label="Contact person" value={doc.customer.contact} max={160} onChange={(contact) => patch("customer", { contact })} />
        </div>
      </MoreOptions>
    </Panel>
  </div>;
  else if (step === "items" && receipt) editor = <Panel title="Payment received" description="Details printed on the receipt.">
    <div className="grid gap-3 sm:grid-cols-2">
      <Amount label="Amount received" value={doc.receipt.amount} onChange={(amount) => patch("receipt", { amount })} />
      <SelectField label="Currency" value={doc.accounting.currency} choices={choices(currencies)} onChange={(currency) => patch("accounting", { currency })} />
      <TextField label="Payment date" type="date" value={doc.receipt.paymentDate} onChange={(paymentDate) => patch("receipt", { paymentDate })} />
      <TextField label="Payment method" value={doc.receipt.method} max={160} placeholder="Bank transfer, UPI, cash" onChange={(method) => patch("receipt", { method })} />
      <TextField className="sm:col-span-2" label="Transaction reference" value={doc.receipt.transaction} max={160} onChange={(transaction) => patch("receipt", { transaction })} />
    </div>
  </Panel>;
  else if (step === "items") editor = <Panel title="Items" description={delivery ? "Goods included in this delivery." : "Products or services with quantity, price and tax rate."}
    action={!delivery ? <span className="text-sm text-muted-foreground">{doc.accounting.currency} · tax {doc.accounting.pricing === "Inclusive" ? "included" : "added"}</span> : undefined}>
    {doc.items.length ? <ol className="grid gap-3">{doc.items.map((item, index) => <ItemRow key={index} item={item} index={index} count={doc.items.length} delivery={delivery}
      total={totals?.lines[index] && totals.format(totals.lines[index].total)} onPatch={(value) => patchItem(index, value)}
      onMove={(target) => { const items = [...doc.items]; [items[index], items[target]] = [items[target], items[index]]; update({ ...doc, items }); }}
      onDuplicate={() => update({ ...doc, items: [...doc.items.slice(0, index + 1), { ...item }, ...doc.items.slice(index + 1)] })}
      onRemove={() => update({ ...doc, items: doc.items.filter((_, i) => i !== index) })} />)}</ol>
      : <Notice>No items yet. Add a product or service to begin.</Notice>}
    <button type="button" disabled={doc.items.length >= 100} onClick={() => update({ ...doc, items: [...doc.items, { ...blankItem }] })}
      className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm font-medium text-muted-foreground hover:border-primary hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">
      <Plus aria-hidden="true" className="size-4" />Add item {doc.items.length >= 100 && "(limit 100)"}
    </button>
    {totals && !delivery && <Totals totals={totals} doc={doc} />}
    <MoreOptions title="Import items from CSV or TSV">
      <p className="text-sm text-muted-foreground">Use headers <code className="rounded bg-muted px-1">name</code>, description, sku, quantity, unit, price and tax. Items are added to the list, up to 100.</p>
      <TableImporter label="Choose item CSV or TSV" allowXlsx={false} onImport={(table) => {
        const [header, ...rows] = table.sheets[0].rows;
        const keys = header?.map((value) => value.trim().toLowerCase()) ?? [];
        if (!keys.includes("name")) { setImportMessage("The file needs a name column."); return; }
        const items = rows.filter((row) => row.some((value) => value.trim())).map((row) => ({
          ...blankItem, ...Object.fromEntries(["name", "description", "sku", "quantity", "unit", "price", "tax"].filter((key) => keys.includes(key)).map((key) => [key, row[keys.indexOf(key)] ?? ""])),
        }));
        const existing = doc.items.length === 1 && !doc.items[0].name && !doc.items[0].description ? [] : doc.items;
        const updated = documentSchema.safeParse({ ...doc, items: [...existing, ...items] });
        if (!items.length || !updated.success) { setImportMessage("Check the 100-item limit, text lengths and numeric fields, then try again."); return; }
        update(updated.data); setImportMessage(`Imported ${items.length} items.`);
      }} />
      {importMessage && <p role="status" className="text-sm text-muted-foreground">{importMessage}</p>}
    </MoreOptions>
  </Panel>;
  else if (step === "totals") editor = <div className="grid gap-6">
    {!receipt && !delivery && <Panel title="Currency, tax and discounts" description="Tax labels and rates are your choice. The tool does not decide which tax applies.">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label="Currency" value={doc.accounting.currency} choices={choices(currencies)} onChange={(currency) => patch("accounting", { currency })} />
        <SelectField label="Tax label" value={doc.accounting.taxMode} choices={choices(["GST", "VAT", "Sales tax", "CGST + SGST", "IGST", "Custom"] as const)} onChange={(taxMode) => patch("accounting", { taxMode })} />
        {doc.accounting.taxMode === "Custom" && <TextField label="Custom tax label" value={doc.accounting.taxLabel} max={28} onChange={(taxLabel) => patch("accounting", { taxLabel })} />}
      </div>
      <Segmented label="Item prices" value={doc.accounting.pricing} options={[["Exclusive", "Exclude tax (tax added)"], ["Inclusive", "Include tax"]]} onChange={(pricing) => patch("accounting", { pricing })} />
      <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,12rem)] sm:items-end">
        <Segmented label="Document discount" value={doc.accounting.discountMode} options={[["None", "None"], ["Percent", "Percent %"], ["Fixed", "Fixed amount"]]} onChange={(discountMode) => patch("accounting", { discountMode })} />
        {doc.accounting.discountMode !== "None" && <Amount label={doc.accounting.discountMode === "Percent" ? "Discount %" : "Discount amount"} value={doc.accounting.discount} onChange={(discount) => patch("accounting", { discount })} />}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Amount label="Shipping or charges" value={doc.accounting.shipping} onChange={(shipping) => patch("accounting", { shipping })} />
        <TextField label="Rounding" value={doc.accounting.rounding} inputMode="decimal" max={15} placeholder="0.00" onChange={(rounding) => patch("accounting", { rounding })}
          error={/^-?(?:\d{0,6}(?:\.\d{0,4})?)$/.test(doc.accounting.rounding) ? undefined : "Use a number such as -0.25"} />
        <Amount label="Amount paid" value={doc.accounting.paid} onChange={(paid) => patch("accounting", { paid })} />
      </div>
      {totals && <Totals totals={totals} doc={doc} />}
      <MoreOptions title="How totals are calculated">
        <p className="text-sm leading-relaxed text-muted-foreground">Quantity × unit price, minus the line discount. The document discount is shared across lines in proportion to their value. Tax is then added (exclusive) or extracted from the price (inclusive), so it is never applied twice. Shipping and rounding are added after tax. CGST and SGST split the line tax equally. Currency changes formatting only and never converts amounts.</p>
      </MoreOptions>
    </Panel>}
    {fields.payment && <Panel title="Payment details" description="Printed under the totals so the customer knows how to pay.">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Payment terms" multiline rows={2} max={1600} value={doc.details.paymentTerms} placeholder="Net 14 days" onChange={(paymentTerms) => patch("details", { paymentTerms })} />
        <TextField label="Bank account details" multiline rows={3} max={1600} value={doc.company.bank} onChange={(bank) => patch("company", { bank })} />
        <TextField label="Payment instructions" multiline rows={3} max={1600} value={doc.company.payment} placeholder="UPI ID, payment link" onChange={(payment) => patch("company", { payment })} />
      </div>
    </Panel>}
    <Panel title="Notes and terms" description="Optional text at the end of the document.">
      {fields.delivery && <TextField label="Delivery terms" multiline rows={2} max={1600} value={doc.details.deliveryTerms} onChange={(deliveryTerms) => patch("details", { deliveryTerms })} />}
      <TextField label="Notes" multiline rows={2} max={1600} value={doc.details.notes} placeholder="Thank you for your business." onChange={(notes) => patch("details", { notes })} />
      <TextField label="Terms and conditions" multiline rows={3} max={1600} value={doc.details.terms} onChange={(terms) => patch("details", { terms })} />
    </Panel>
  </div>;
  else editor = <div className="grid gap-6">
    <Panel title="Template" description="Layout and colour of the PDF.">
      <ChoiceCards label="Template" hideLabel columns="sm:grid-cols-3" value={doc.style.template} onChange={(template) => patch("style", { template })} options={templates.map((template) => ({
        id: template, title: template, visual: <TemplateThumb template={template} color={doc.style.color} />,
        description: { Minimal: "Clean and light", Modern: "Brand-coloured header", Corporate: "Formal, ruled layout" }[template],
      }))} />
      <div className="grid gap-1.5">
        <span className="text-sm font-medium" id="brand-colour">Brand colour</span>
        <div role="group" aria-labelledby="brand-colour" className="flex flex-wrap items-center gap-2">
          {swatches.map((swatch) => <button key={swatch} type="button" aria-label={`Use ${swatch}`} aria-pressed={doc.style.color.toLowerCase() === swatch.toLowerCase()}
            onClick={() => patch("style", { color: swatch })} style={{ background: swatch }}
            className="size-8 rounded-full ring-offset-2 ring-offset-card aria-pressed:ring-2 aria-pressed:ring-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />)}
          <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">Custom<input className="h-8 w-10 cursor-pointer rounded border border-border bg-background" type="color" value={doc.style.color} onChange={(event) => patch("style", { color: event.target.value })} /></label>
        </div>
      </div>
    </Panel>
    <Panel title="Page and placement">
      <Segmented label="Page size" value={doc.style.paper} options={[["A4", "A4"], ["US Letter", "US Letter"], ["A5", "A5"]]} onChange={(paper) => patch("style", { paper })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Logo position" value={doc.style.logoPosition} options={[["Left", "Left"], ["Right", "Right"]]} onChange={(logoPosition) => patch("style", { logoPosition })} />
        <Segmented label="Signature position" value={doc.style.signaturePosition} options={[["Left", "Left"], ["Right", "Right"]]} onChange={(signaturePosition) => patch("style", { signaturePosition })} />
      </div>
      <TextField label="Footer text" value={doc.style.footer} max={100} placeholder="Company name · website" onChange={(footer) => patch("style", { footer })} hint="Printed at the bottom of every page with the page number." />
      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm font-medium">Show on the document</legend>
        <CheckField label="Item codes (SKU)" checked={doc.style.showCodes} onChange={(showCodes) => patch("style", { showCodes })} />
        <CheckField label="Tax column and breakdown" checked={doc.style.showTax} onChange={(showTax) => patch("style", { showTax })} />
        <CheckField label="Payment terms, amount paid and balance" checked={doc.style.showPayment} onChange={(showPayment) => patch("style", { showPayment })} />
      </fieldset>
    </Panel>
  </div>;

  const previewPanel = <section aria-label="Document preview" className="grid min-w-0 gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-base font-semibold">Preview</h2>
      <div className="flex flex-wrap gap-2">
        {ready ? <>
          <a className={buttonClass} href={ready.url} target="_blank" rel="noopener noreferrer"><Printer aria-hidden="true" className="size-4" />Print</a>
          <a className={primaryClass} href={ready.url} download={name}><Download aria-hidden="true" className="size-4" />Download PDF</a>
        </> : <span className={`${primaryClass} pointer-events-none opacity-50`} aria-disabled="true"><Download aria-hidden="true" className="size-4" />Download PDF</span>}
      </div>
    </div>
    {ready ? <PdfPreview file={ready.file} /> : <div className="grid place-items-center rounded-xl bg-muted/70 p-4">
      <div className="grid aspect-[1/1.414] w-full max-w-xs content-start gap-2 rounded-md bg-white p-5 shadow-md ring-1 ring-black/5">
        <span className="h-4 w-1/2 rounded bg-slate-200" /><span className="h-2 w-1/3 rounded bg-slate-100" />
        <span className="mt-4 h-2 w-2/5 rounded bg-slate-100" /><span className="h-2 w-1/3 rounded bg-slate-100" />
        <span className="mt-4 h-3 rounded bg-slate-100" /><span className="h-2 rounded bg-slate-50" /><span className="h-2 rounded bg-slate-50" /><span className="h-2 rounded bg-slate-50" />
        <span className="mt-2 h-3 w-1/2 justify-self-end rounded bg-slate-100" />
      </div>
    </div>}
    {!ready && (missing.length ? <div className="grid gap-2 rounded-xl border border-border p-3" role="status">
      <p className="text-sm font-medium">To create the PDF:</p>
      <ul className="grid gap-1">{missing.map(({ text, step: target }) => <li key={text}>
        <button type="button" onClick={() => go(target)} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
          <span className="flex items-center gap-2"><span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />{text}</span><span className="text-xs">Go to {steps.find(({ id }) => id === target)?.title} →</span>
        </button>
      </li>)}</ul>
    </div> : issue ? <Notice tone="error" role="alert">{issue}</Notice>
      : fault?.doc === doc ? <Notice tone="error" role="alert">{fault.message} <button type="button" className="font-medium underline" onClick={() => { setFault(undefined); setRevision(revision + 1); }}>Retry</button></Notice>
        : <p role="status" className="text-sm text-muted-foreground">Preparing preview…</p>)}
    {totals && <div className="rounded-xl border border-border p-3"><Totals compact totals={totals} doc={doc} /></div>}
    <button type="button" onClick={() => setLibrary(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
      <FolderOpen aria-hidden="true" className="size-4" />Drafts, saved profiles and JSON files
    </button>
  </section>;

  return <ToolPageLayout tool={metadata} workspaceContent={<div className="grid min-w-0 gap-6">
    <ChoiceCards label="What are you creating?" columns="grid-cols-2 sm:grid-cols-4 xl:grid-cols-7" value={doc.type} onChange={(type) => update({ ...doc, type })}
      options={documentTypes.map((type) => ({ id: type, title: type, description: typeInfo[type].hint, icon: typeInfo[type].icon }))} />
    <div className="lg:hidden"><Segmented label="Workspace view" hideLabel value={mode} options={[["editor", "Edit"], ["preview", "Preview"]]} onChange={setMode} /></div>
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className={`${mode === "editor" ? "grid" : "hidden lg:grid"} min-w-0 gap-5`}>
        <Stepper label="Document steps" steps={steps} value={step} onChange={setStep} done={done} />
        <div className="grid min-w-0 gap-6">{editor}</div>
        {footer}
      </div>
      <aside className={`${mode === "preview" ? "grid" : "hidden lg:grid"} min-w-0 lg:sticky lg:top-20`}>{previewPanel}</aside>
    </div>
    <div className="sticky bottom-3 z-20 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-lg lg:hidden">
      <div className="min-w-0 text-sm"><p className="text-xs text-muted-foreground">{receipt ? "Amount received" : delivery ? doc.type : "Grand total"}</p>
        <p className="truncate font-semibold tabular-nums">{delivery ? `${doc.items.length} items` : totals ? totals.format(totals.total) : "—"}</p></div>
      {ready ? <a className={primaryClass} href={ready.url} download={name}><Download aria-hidden="true" className="size-4" />Download PDF</a>
        : <button type="button" className={buttonClass} onClick={() => setMode(mode === "editor" ? "preview" : "editor")}>{mode === "editor" ? "Preview" : "Edit"}</button>}
    </div>
    <Modal open={library} onClose={() => setLibrary(false)} title="Drafts and files" description="Everything here stays in this browser unless you download it. Browser storage can be cleared and is readable by others using this browser profile.">
      <LocalPresets title="Company profile" storageKey="iusedaily.document-company.v1" schema={companySchema} value={doc.company}
        onLoad={(company) => { update({ ...doc, company }); setLibrary(false); }} note="Saves your business details, including any bank details, logo and signature." />
      <LocalPresets title="Document draft" storageKey="iusedaily.document-drafts.v1" schema={documentSchema} value={doc}
        onLoad={(value) => { update(value); setLibrary(false); }} note="Saves the whole document, including customer and banking details." />
      <div className="grid gap-3 rounded-2xl border border-border p-4">
        <h3 className="text-sm font-semibold">Editable JSON file</h3>
        <p className="text-sm text-muted-foreground">Download a file you can import later on any device.</p>
        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} type="button" onClick={() => {
            if (!documentSchema.safeParse(doc).success) { setStatus("Check the text lengths, dates and numeric fields before exporting."); return; }
            json.ready(new Blob([JSON.stringify({ version: 1, document: doc }, null, 2)], { type: "application/json" }), safeFilename(name, "json"));
          }}><FileSpreadsheet aria-hidden="true" className="size-4" />Prepare editable JSON</button>
          <DownloadLink result={json.result} label="Download editable JSON" />
          <label className={`${buttonClass} cursor-pointer`}>Import editable JSON<input className="sr-only" type="file" accept=".json,application/json" onChange={(event) => { void readJson(event.target.files?.[0]); event.target.value = ""; }} /></label>
        </div>
        {status && <p className="text-sm text-muted-foreground" role="status">{status}</p>}
      </div>
      <button className={`${buttonClass} justify-self-start text-destructive`} type="button" onClick={() => { if (window.confirm("Reset this document to its initial values?")) { update(blankDocument); setStep("details"); setLibrary(false); } }}>
        <RotateCcw aria-hidden="true" className="size-4" />Start a new blank document
      </button>
    </Modal>
  </div>} />;
}
