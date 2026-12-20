"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  ArrowDown, ArrowUp, Calculator, ChevronDown, Copy, Download, Eye, FileClock, FileSpreadsheet, FileText, FolderOpen, Plus,
  Printer, Receipt, RotateCcw, ShoppingCart, Trash2, Truck, type LucideIcon,
} from "lucide-react";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { sampleQuotation } from "@/app/config/business-samples";
import { ArtField } from "@/app/components/tools/business/art-field";
import { buttonClass, CheckField, DownloadLink, primaryClass, safeFilename, SelectField, TextField, useFileResult } from "@/app/components/tools/business/controls";
import { LocalPresets } from "@/app/components/tools/business/local-presets";
import { PdfPreview } from "@/app/components/tools/business/pdf-preview";
import { ChoiceCards, FormSection, IconButton, Modal, MoreOptions, Notice, Pills, Segmented } from "@/app/components/tools/business/studio-ui";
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
type SectionId = "type" | "details" | "business" | "customer" | "items" | "totals" | "notes" | "design" | "review";

const typeIcons: Record<DocType, LucideIcon> = {
  Invoice: FileText, Quotation: FileText, Estimate: Calculator, "Purchase order": ShoppingCart,
  "Delivery note": Truck, "Payment receipt": Receipt, "Proforma invoice": FileClock,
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

function Amount({ label, value, onChange, hint }: { label: string; value: string; onChange: (value: string) => void; hint?: string }) {
  return <TextField label={label} value={value} onChange={onChange} inputMode="decimal" max={15} placeholder="0.00" hint={hint} error={amountError(value)} />;
}

function Totals({ totals, doc }: { totals: ReturnType<typeof calculateDocument>; doc: Doc }) {
  const zero = BigInt(0);
  const rows: [string, bigint][] = doc.type === "Payment receipt" ? [] : [
    [doc.accounting.pricing === "Inclusive" ? "Subtotal (tax inclusive)" : "Subtotal", totals.subtotal],
    ["Line discounts", -totals.lineDiscount], ["Document discount", -totals.documentDiscount],
    ...totals.taxTotals.map(([label, amount]): [string, bigint] => [label + (doc.accounting.pricing === "Inclusive" ? " (included)" : ""), amount]),
    ["Shipping and charges", totals.shipping], ["Rounding", totals.rounding],
  ];
  return <dl className="ml-auto grid w-full max-w-sm gap-1.5 text-sm">
    {rows.filter(([label, value]) => value !== zero || label.startsWith("Subtotal")).map(([label, value]) => <div key={label} className="flex justify-between gap-3 text-muted-foreground">
      <dt>{label}</dt><dd className="tabular-nums">{totals.format(value)}</dd>
    </div>)}
    <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-border pt-2">
      <dt className="font-semibold">{doc.type === "Payment receipt" ? "Amount received" : "Grand total"}</dt>
      <dd className="text-lg font-semibold tabular-nums">{totals.format(totals.total)}</dd>
    </div>
    {doc.type !== "Payment receipt" && totals.payment !== zero && <div className="flex justify-between gap-3 text-muted-foreground">
      <dt>{totals.balance < zero ? "Credit balance" : "Balance due"}</dt><dd className="tabular-nums">{totals.format(totals.balance < zero ? -totals.balance : totals.balance)}</dd>
    </div>}
  </dl>;
}

const itemGrid = (delivery: boolean) => delivery
  ? "sm:grid-cols-[1.5rem_minmax(0,1fr)_5.5rem_7rem]"
  : "sm:grid-cols-[1.5rem_minmax(0,1fr)_4.5rem_6.5rem_4.5rem_7rem]";

function ItemRow({ item, index, count, delivery, total, onPatch, onMove, onDuplicate, onRemove }: {
  item: DocumentItem; index: number; count: number; delivery: boolean; total?: string;
  onPatch: (patch: Partial<DocumentItem>) => void; onMove: (target: number) => void; onDuplicate: () => void; onRemove: () => void;
}) {
  const [open, setOpen] = useState(Boolean(item.description || item.sku || item.discountMode !== "None"));
  const n = index + 1;
  return <li className="border-b border-border py-3">
    <div className={`grid min-w-0 grid-cols-2 items-start gap-2 ${itemGrid(delivery)}`}>
      <span className="col-span-2 pt-2.5 text-xs font-semibold text-muted-foreground sm:col-span-1" aria-hidden="true">{n}</span>
      <TextField compact tableLabel className="col-span-2 sm:col-span-1" label={`Item ${n} name`} value={item.name} placeholder="Product or service" max={160} onChange={(name) => onPatch({ name })} error={!item.name.trim() ? "Required" : undefined} />
      <TextField compact tableLabel label={`Item ${n} quantity`} value={item.quantity} inputMode="decimal" max={15} onChange={(quantity) => onPatch({ quantity })} error={!(Number(item.quantity) > 0) || amountError(item.quantity) ? "Above 0" : undefined} />
      {delivery ? <TextField compact tableLabel label={`Item ${n} unit`} value={item.unit} placeholder="pcs" max={160} onChange={(unit) => onPatch({ unit })} /> : <>
        <TextField compact tableLabel label={`Item ${n} unit price`} value={item.price} inputMode="decimal" max={15} placeholder="0.00" onChange={(price) => onPatch({ price })} error={amountError(item.price) && "Invalid"} />
        <TextField compact tableLabel label={`Item ${n} tax %`} value={item.tax} inputMode="decimal" max={15} placeholder="0" onChange={(tax) => onPatch({ tax })} error={amountError(item.tax) && "Invalid"} />
        <p className="self-center text-right text-sm font-semibold tabular-nums sm:pt-0" aria-label={`Item ${n} line total`}>{total ?? "—"}</p>
      </>}
    </div>
    <div className="sm:pl-8">
      <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-8 items-center gap-1 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
          <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />Description, code{delivery ? "" : ", unit and discount"}
        </button>
        <div className="flex items-center gap-0.5">
          <IconButton label={`Move item ${n} up`} icon={ArrowUp} disabled={!index} onClick={() => onMove(index - 1)} />
          <IconButton label={`Move item ${n} down`} icon={ArrowDown} disabled={index === count - 1} onClick={() => onMove(index + 1)} />
          <IconButton label={`Duplicate item ${n}`} icon={Copy} disabled={count >= 100} onClick={onDuplicate} />
          <IconButton label={`Remove item ${n}`} icon={Trash2} tone="danger" onClick={onRemove} />
        </div>
      </div>
      {open && <div className="mt-2 grid max-w-xl gap-3">
        <TextField compact label="Description" multiline rows={2} max={1600} value={item.description} onChange={(description) => onPatch({ description })} />
        <TextField compact label="SKU or service code" value={item.sku} max={160} onChange={(sku) => onPatch({ sku })} />
        {!delivery && <TextField compact label="Unit" value={item.unit} placeholder="pcs, hrs, kg" max={160} onChange={(unit) => onPatch({ unit })} />}
        {!delivery && <Segmented size="sm" label="Line discount" value={item.discountMode} options={[["None", "None"], ["Percent", "Percent %"], ["Fixed", "Fixed amount"]]} onChange={(discountMode) => onPatch({ discountMode })} />}
        {!delivery && item.discountMode !== "None" && <TextField compact label={item.discountMode === "Percent" ? "Discount %" : "Discount amount"} value={item.discount} inputMode="decimal" max={15} onChange={(discount) => onPatch({ discount })} error={amountError(item.discount)} />}
      </div>}
    </div>
  </li>;
}

export default function DocumentPage() {
  const [doc, setDoc] = useState(blankDocument);
  const [library, setLibrary] = useState(false);
  const [artifact, setArtifact] = useState<{ doc: Doc; file: File; url: string }>();
  const [fault, setFault] = useState<{ doc: Doc; message: string }>();
  const [status, setStatus] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const json = useFileResult();
  const top = useRef<HTMLDivElement>(null);
  const fields = documentFields[doc.type];
  const receipt = doc.type === "Payment receipt", delivery = doc.type === "Delivery note", financial = !receipt && !delivery;

  const issue = useMemo(() => {
    const error = documentIssue(doc);
    if (error) return error;
    try { calculateDocument(doc); return ""; } catch (cause) { return (cause as Error).message; }
  }, [doc]);
  const totals = useMemo(() => {
    try { return documentSchema.safeParse(doc).success ? calculateDocument(doc) : undefined; } catch { return undefined; }
  }, [doc]);
  const missing = useMemo(() => {
    const list: { text: string; section: SectionId }[] = [];
    if (!doc.company.name.trim()) list.push({ text: "Add your business name", section: "business" });
    if (receipt) {
      if (!(Number(doc.receipt.amount) > 0)) list.push({ text: "Enter the amount received", section: "items" });
      if (!doc.receipt.paymentDate) list.push({ text: "Choose the payment date", section: "items" });
      if (!doc.receipt.method.trim()) list.push({ text: "Enter the payment method", section: "items" });
    } else {
      if (!doc.items.length) list.push({ text: "Add at least one item", section: "items" });
      else if (doc.items.some(({ name }) => !name.trim())) list.push({ text: "Name every item", section: "items" });
      if (doc.items.some(({ quantity }) => !(Number(quantity) > 0))) list.push({ text: "Give every item a quantity above zero", section: "items" });
    }
    return list;
  }, [doc, receipt]);
  const name = safeFilename([doc.type, documentNumber(doc)].filter(Boolean).join("-"), "pdf");

  useEffect(() => {
    if (issue) return;
    let cancelled = false;
    let url = "";
    const timer = setTimeout(() => {
      const tracking = beginToolOperation("generate", "pdf");
      void import("@/src/components/tools/processors/business/document-pdf").then(({ renderDocument }) => renderDocument(doc)).then(({ bytes }) => {
        if (cancelled) return;
        const file = new File([Uint8Array.from(bytes)], name, { type: "application/pdf" });
        url = URL.createObjectURL(file);
        setArtifact({ doc, file, url });
        tracking.complete();
      }).catch((error: Error) => {
        if (cancelled) return;
        tracking.error();
        setFault({ doc, message: error.message });
      });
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
  function jump(section: SectionId) {
    const element = document.getElementById(`doc-${section}`);
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
    element?.querySelector<HTMLElement>("input, textarea, select, button")?.focus({ preventScroll: true });
  }
  async function readJson(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2 * 1024 ** 2) throw new Error("too large");
      update(packageSchema.parse(JSON.parse(await file.text())).document);
      setStatus("Editable document imported.");
    } catch { setStatus("Could not import this file. Choose a valid version 1 document JSON under 2 MiB."); }
  }

  const counterpart = doc.type === "Purchase order" ? "Supplier" : "Bill to";
  let number = 0;
  const next = () => ++number;

  return <ToolPageLayout tool={metadata} compactWorkspace workspaceContent={<div ref={top} className="grid w-full min-w-0 gap-8">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button type="button" className={buttonClass} onClick={() => {
        if (doc !== blankDocument && !window.confirm("Replace the current document with a fictional sample quotation?")) return;
        update(sampleQuotation);
      }}>Load sample quotation</button>
      <p className="max-w-lg text-sm text-muted-foreground">Try a practice quote, then switch to Invoice to see the due-date field. Use a new document number when issuing a real invoice.</p>
    </div>
    <FormSection id="doc-type" number={next()} title="Document type" description="Fields below adapt to the document you choose."
      action={<button type="button" onClick={() => setLibrary(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary dark:text-blue-300">
        <FolderOpen aria-hidden="true" className="size-4" />Drafts and files</button>}>
      <Pills label="Document type" value={doc.type} onChange={(type) => update({ ...doc, type })} options={documentTypes.map((type) => [type, type, typeIcons[type]] as const)} />
    </FormSection>

    <FormSection id="doc-details" number={next()} title="Document details" description="Number and dates shown at the top of the document.">
      <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
        <TextField label="Prefix" value={doc.details.prefix} max={20} placeholder="INV-" onChange={(prefix) => patch("details", { prefix })} />
        <TextField label="Document number" value={doc.details.number} max={160} placeholder="0001" onChange={(value) => patch("details", { number: value })} />
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">Use your own numbering sequence. Numbers are not checked for uniqueness or issued from a legal register.</p>
      <TextField label="Issue date" type="date" value={doc.details.issue} onChange={(issue) => patch("details", { issue })} />
      {fields.due && <TextField label="Due date" type="date" value={doc.details.due} onChange={(due) => patch("details", { due })} />}
      {fields.valid && <TextField label="Validity date" type="date" value={doc.details.valid} onChange={(valid) => patch("details", { valid })} />}
      <MoreOptions title="Reference numbers and custom heading" count={[doc.details.reference, doc.details.purchaseOrder, doc.details.heading].filter(Boolean).length}>
        <TextField label="Reference number" value={doc.details.reference} max={160} onChange={(reference) => patch("details", { reference })} />
        {fields.order && <TextField label="Purchase order reference" value={doc.details.purchaseOrder} max={160} onChange={(purchaseOrder) => patch("details", { purchaseOrder })} />}
        <TextField label="Custom document heading" value={doc.details.heading} max={160} placeholder={doc.type} onChange={(heading) => patch("details", { heading })} hint="Replaces the document type at the top of the PDF." />
      </MoreOptions>
    </FormSection>

    <FormSection id="doc-business" number={next()} title={doc.type === "Purchase order" ? "Your business (buyer)" : "Your business"} description="Shown as the sender of the document.">
      <TextField label="Business name" required value={doc.company.name} max={160} onChange={(value) => patch("company", { name: value })} />
      <TextField label="Address" multiline rows={3} value={doc.company.address} max={1600} onChange={(address) => patch("company", { address })} />
      <TextField label="Email" type="email" inputMode="email" value={doc.company.email} max={160} onChange={(email) => patch("company", { email })} />
      <TextField label="Phone" type="tel" inputMode="tel" value={doc.company.phone} max={160} onChange={(phone) => patch("company", { phone })} />
      <MoreOptions title="Country, website and registration numbers" count={[doc.company.country, doc.company.website, doc.company.taxId, doc.company.registration].filter(Boolean).length}>
        <TextField label="Country" value={doc.company.country} max={160} onChange={(country) => patch("company", { country })} />
        <TextField label="Website" value={doc.company.website} max={160} onChange={(website) => patch("company", { website })} />
        <TextField label="Tax registration number" value={doc.company.taxId} max={160} placeholder="GSTIN, VAT number" onChange={(taxId) => patch("company", { taxId })} />
        <TextField label="Company registration number" value={doc.company.registration} max={160} onChange={(registration) => patch("company", { registration })} />
      </MoreOptions>
      <MoreOptions title="Logo and signature" count={[doc.company.logo, doc.company.signature].filter(Boolean).length}>
        <ArtField label="Logo" value={doc.company.logo} onChange={(logo) => patch("company", { logo })} hint="PNG, JPEG or WebP up to 2 MiB." />
        <ArtField label="Signature" value={doc.company.signature} onChange={(signature) => patch("company", { signature })} hint="Printed above “Authorized signature”." />
      </MoreOptions>
    </FormSection>

    <FormSection id="doc-customer" number={next()} title={counterpart} description={doc.type === "Purchase order" ? "The supplier you are ordering from." : "The customer receiving this document."}>
      <TextField label="Contact name" value={doc.customer.name} max={160} onChange={(value) => patch("customer", { name: value })} />
      <TextField label="Company" value={doc.customer.company} max={160} onChange={(company) => patch("customer", { company })} />
      <TextField label="Billing address" multiline rows={3} value={doc.customer.billing} max={1600} onChange={(billing) => patch("customer", { billing })} />
      {fields.delivery && <div className="grid gap-1.5">
        <TextField label="Shipping address" multiline rows={3} value={doc.customer.shipping} max={1600} placeholder="Leave blank if not needed" onChange={(shipping) => patch("customer", { shipping })} />
        <button type="button" disabled={!doc.customer.billing} className="justify-self-start rounded text-sm font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline dark:text-blue-300" onClick={() => patch("customer", { shipping: doc.customer.billing })}>Copy billing address to shipping</button>
      </div>}
      <TextField label="Customer email" type="email" inputMode="email" value={doc.customer.email} max={160} onChange={(email) => patch("customer", { email })} />
      <MoreOptions title="Phone, tax number and contact person" count={[doc.customer.phone, doc.customer.taxId, doc.customer.contact].filter(Boolean).length}>
        <TextField label="Customer phone" type="tel" inputMode="tel" value={doc.customer.phone} max={160} onChange={(phone) => patch("customer", { phone })} />
        <TextField label="Customer tax registration number" value={doc.customer.taxId} max={160} onChange={(taxId) => patch("customer", { taxId })} />
        <TextField label="Contact person" value={doc.customer.contact} max={160} onChange={(contact) => patch("customer", { contact })} />
      </MoreOptions>
    </FormSection>

    {receipt ? <FormSection id="doc-items" number={next()} title="Payment received" description="Details printed on the receipt.">
      <Amount label="Amount received" value={doc.receipt.amount} onChange={(amount) => patch("receipt", { amount })} />
      <SelectField label="Currency" value={doc.accounting.currency} choices={choices(currencies)} onChange={(currency) => patch("accounting", { currency })} />
      <TextField label="Payment date" type="date" value={doc.receipt.paymentDate} onChange={(paymentDate) => patch("receipt", { paymentDate })} />
      <TextField label="Payment method" value={doc.receipt.method} max={160} placeholder="Bank transfer, UPI, cash" onChange={(method) => patch("receipt", { method })} />
      <TextField label="Transaction reference" value={doc.receipt.transaction} max={160} onChange={(transaction) => patch("receipt", { transaction })} />
    </FormSection> : <FormSection id="doc-items" number={next()} title="Items" description={delivery ? "Goods included in this delivery." : `Prices in ${doc.accounting.currency}, tax ${doc.accounting.pricing === "Inclusive" ? "included in prices" : "added to prices"}.`}>
      <div>
        <div aria-hidden="true" className={`hidden gap-2 border-b border-border pb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground sm:grid ${itemGrid(delivery)}`}>
          <span>#</span><span>Item</span><span>Qty</span>{delivery ? <span>Unit</span> : <><span>Unit price</span><span>Tax %</span><span className="text-right">Amount</span></>}
        </div>
        {doc.items.length ? <ol>{doc.items.map((item, index) => <ItemRow key={index} item={item} index={index} count={doc.items.length} delivery={delivery}
          total={totals?.lines[index] && totals.format(totals.lines[index].total)} onPatch={(value) => patchItem(index, value)}
          onMove={(target) => { const items = [...doc.items]; [items[index], items[target]] = [items[target], items[index]]; update({ ...doc, items }); }}
          onDuplicate={() => update({ ...doc, items: [...doc.items.slice(0, index + 1), { ...item }, ...doc.items.slice(index + 1)] })}
          onRemove={() => update({ ...doc, items: doc.items.filter((_, i) => i !== index) })} />)}</ol>
          : <p className="py-4 text-sm text-muted-foreground">No items yet. Add a product or service to begin.</p>}
        <button type="button" disabled={doc.items.length >= 100} onClick={() => update({ ...doc, items: [...doc.items, { ...blankItem }] })}
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 dark:text-blue-300">
          <Plus aria-hidden="true" className="size-4" />Add item {doc.items.length >= 100 && "(limit 100)"}
        </button>
      </div>
      {totals && financial && <Totals totals={totals} doc={doc} />}
      <MoreOptions title="Import items from a CSV or TSV file">
        <p className="text-sm text-muted-foreground">Use the headers <code className="rounded bg-muted px-1">name</code>, description, sku, quantity, unit, price and tax. Items are added to the list, up to 100.</p>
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
    </FormSection>}

    {financial && <FormSection id="doc-totals" number={next()} title="Tax, discounts and payment" description="Tax labels and rates are your choice. The tool does not decide which tax applies.">
      <SelectField label="Currency" value={doc.accounting.currency} choices={choices(currencies)} onChange={(currency) => patch("accounting", { currency })} />
      <Segmented label="Item prices" value={doc.accounting.pricing} options={[["Exclusive", "Tax added to prices"], ["Inclusive", "Prices include tax"]]} onChange={(pricing) => patch("accounting", { pricing })} />
      <SelectField label="Tax label" value={doc.accounting.taxMode} choices={choices(["GST", "VAT", "Sales tax", "CGST + SGST", "IGST", "Custom"] as const)} onChange={(taxMode) => patch("accounting", { taxMode })} />
      {doc.accounting.taxMode === "Custom" && <TextField label="Custom tax label" value={doc.accounting.taxLabel} max={28} onChange={(taxLabel) => patch("accounting", { taxLabel })} />}
      <Segmented label="Document discount" value={doc.accounting.discountMode} options={[["None", "None"], ["Percent", "Percent %"], ["Fixed", "Fixed amount"]]} onChange={(discountMode) => patch("accounting", { discountMode })} />
      {doc.accounting.discountMode !== "None" && <Amount label={doc.accounting.discountMode === "Percent" ? "Discount %" : "Discount amount"} value={doc.accounting.discount} onChange={(discount) => patch("accounting", { discount })} />}
      <Amount label="Shipping or additional charges" value={doc.accounting.shipping} onChange={(shipping) => patch("accounting", { shipping })} />
      <Amount label="Amount already paid" value={doc.accounting.paid} onChange={(paid) => patch("accounting", { paid })} hint="Shown with the balance due." />
      <MoreOptions title="Rounding adjustment" count={doc.accounting.rounding ? 1 : 0}>
        <TextField label="Rounding adjustment" value={doc.accounting.rounding} inputMode="decimal" max={15} placeholder="0.00" onChange={(rounding) => patch("accounting", { rounding })}
          error={/^-?(?:\d{0,6}(?:\.\d{0,4})?)$/.test(doc.accounting.rounding) ? undefined : "Use a number such as -0.25"} hint="Added after tax. Use a negative value to round down." />
      </MoreOptions>
      {fields.payment && <>
        <TextField label="Payment terms" multiline rows={2} max={1600} value={doc.details.paymentTerms} placeholder="Net 14 days" onChange={(paymentTerms) => patch("details", { paymentTerms })} />
        <TextField label="Bank account details" multiline rows={3} max={1600} value={doc.company.bank} onChange={(bank) => patch("company", { bank })} />
        <TextField label="Payment instructions" multiline rows={2} max={1600} value={doc.company.payment} placeholder="UPI ID or payment link" onChange={(payment) => patch("company", { payment })} />
      </>}
      <MoreOptions title="How totals are calculated">
        <p className="text-sm leading-relaxed text-muted-foreground">Quantity × unit price, minus the line discount. The document discount is shared across lines in proportion to their value. Tax is then added (prices exclude tax) or extracted from the price (prices include tax), so it is never applied twice. Shipping and rounding are added after tax. CGST and SGST split the line tax equally. Currency changes formatting only and never converts amounts.</p>
      </MoreOptions>
    </FormSection>}

    <FormSection id="doc-notes" number={next()} title="Notes and terms" description="Optional text printed at the end of the document.">
      {fields.delivery && <TextField label="Delivery terms" multiline rows={2} max={1600} value={doc.details.deliveryTerms} onChange={(deliveryTerms) => patch("details", { deliveryTerms })} />}
      <TextField label="Notes" multiline rows={2} max={1600} value={doc.details.notes} placeholder="Thank you for your business." onChange={(notes) => patch("details", { notes })} />
      <TextField label="Terms and conditions" multiline rows={3} max={1600} value={doc.details.terms} onChange={(terms) => patch("details", { terms })} />
    </FormSection>

    <FormSection id="doc-design" number={next()} title="Design" description="Template, colour and page size of the PDF.">
      <ChoiceCards label="Template" columns="sm:grid-cols-3" value={doc.style.template} onChange={(template) => patch("style", { template })} options={templates.map((template) => ({
        id: template, title: template, visual: <TemplateThumb template={template} color={doc.style.color} />,
        description: { Minimal: "Clean and light", Modern: "Coloured header", Corporate: "Formal, ruled" }[template],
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
      <Segmented label="Page size" value={doc.style.paper} options={[["A4", "A4"], ["US Letter", "US Letter"], ["A5", "A5"]]} onChange={(paper) => patch("style", { paper })} />
      <TextField label="Footer text" value={doc.style.footer} max={100} placeholder="Company name · website" onChange={(footer) => patch("style", { footer })} hint="Printed at the bottom of every page with the page number." />
      <MoreOptions title="Logo and signature position, visible fields">
        <Segmented label="Logo position" value={doc.style.logoPosition} options={[["Left", "Left"], ["Right", "Right"]]} onChange={(logoPosition) => patch("style", { logoPosition })} />
        <Segmented label="Signature position" value={doc.style.signaturePosition} options={[["Left", "Left"], ["Right", "Right"]]} onChange={(signaturePosition) => patch("style", { signaturePosition })} />
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-medium">Show on the document</legend>
          <CheckField label="Item codes (SKU)" checked={doc.style.showCodes} onChange={(showCodes) => patch("style", { showCodes })} />
          <CheckField label="Tax column and breakdown" checked={doc.style.showTax} onChange={(showTax) => patch("style", { showTax })} />
          <CheckField label="Payment terms, amount paid and balance" checked={doc.style.showPayment} onChange={(showPayment) => patch("style", { showPayment })} />
        </fieldset>
      </MoreOptions>
    </FormSection>

    <FormSection id="doc-review" number={next()} title="Review and download" description="The preview is the exact PDF you will download.">
      {!ready && (missing.length ? <div role="status" className="grid gap-1">
        <p className="text-sm font-medium">Complete these to create the PDF:</p>
        <ul className="grid">{missing.map(({ text, section }) => <li key={text}>
          <button type="button" onClick={() => jump(section)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
            <span className="flex items-center gap-2"><span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />{text}</span><span className="text-xs">Go to field ↑</span>
          </button>
        </li>)}</ul>
      </div> : issue ? <Notice tone="error" role="alert">{issue}</Notice>
        : fault?.doc === doc ? <Notice tone="error" role="alert">{fault.message} <button type="button" className="font-medium underline" onClick={() => { setFault(undefined); setRevision(revision + 1); }}>Retry</button></Notice>
          : <p role="status" className="text-sm text-muted-foreground">Preparing preview…</p>)}
      {ready && <PdfPreview file={ready.file} />}
      {ready && <div className="flex flex-wrap gap-2">
        <a className={primaryClass} href={ready.url} download={name}><Download aria-hidden="true" className="size-4" />Download PDF</a>
        <a className={buttonClass} href={ready.url} target="_blank" rel="noopener noreferrer"><Printer aria-hidden="true" className="size-4" />Open to print</a>
      </div>}
    </FormSection>

    <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-lg">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{receipt ? "Amount received" : delivery ? doc.type : "Grand total"}</p>
        <p className="truncate font-semibold tabular-nums">{delivery ? `${doc.items.length} ${doc.items.length === 1 ? "item" : "items"}` : totals ? totals.format(totals.total) : "—"}
          {!ready && missing.length > 0 && <span className="ml-2 text-xs font-normal text-amber-700 dark:text-amber-300">{missing.length} to complete</span>}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} onClick={() => jump("review")}><Eye aria-hidden="true" className="size-4" />Preview</button>
        {ready ? <a className={primaryClass} href={ready.url} download={name}><Download aria-hidden="true" className="size-4" />Download PDF</a>
          : <span aria-disabled="true" className={`${primaryClass} pointer-events-none opacity-50`}><Download aria-hidden="true" className="size-4" />Download PDF</span>}
      </div>
    </div>

    <Modal open={library} onClose={() => setLibrary(false)} title="Drafts and files" description="Everything here stays in this browser unless you download it. Browser storage can be cleared and is readable by others using this browser profile.">
      <LocalPresets title="Company profile" storageKey="iusedaily.document-company.v1" schema={companySchema} value={doc.company} plain
        onLoad={(company) => { update({ ...doc, company }); setLibrary(false); }} note="Saves your business details, including any bank details, logo and signature." />
      <LocalPresets title="Document draft" storageKey="iusedaily.document-drafts.v1" schema={documentSchema} value={doc} plain
        onLoad={(value) => { update(value); setLibrary(false); }} note="Saves the whole document, including customer and banking details." />
      <div className="grid gap-3 border-t border-border pt-4">
        <h3 className="text-sm font-semibold">Editable JSON file</h3>
        <p className="text-sm text-muted-foreground">Download a file you can import later on any device.</p>
        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} type="button" onClick={() => {
            if (!documentSchema.safeParse(doc).success) { setStatus("Check the text lengths, dates and numeric fields before exporting."); return; }
            json.ready(new Blob([JSON.stringify({ version: 1, document: doc }, null, 2)], { type: "application/json" }), safeFilename(name, "json"));
          }}><FileSpreadsheet aria-hidden="true" className="size-4" />Prepare editable JSON</button>
          <DownloadLink result={json.result} label="Download editable JSON" />
          <label className={`${buttonClass} cursor-pointer focus-within:outline-2 focus-within:outline-primary`}>Import editable JSON<input className="sr-only" type="file" accept=".json,application/json" onChange={(event) => { void readJson(event.target.files?.[0]); event.target.value = ""; }} /></label>
        </div>
        {status && <p className="text-sm text-muted-foreground" role="status">{status}</p>}
      </div>
      <div className="border-t border-border pt-4">
        <button className={`${buttonClass} text-destructive`} type="button" onClick={() => {
          if (window.confirm("Reset this document to its initial values?")) { update(blankDocument); setLibrary(false); top.current?.scrollIntoView({ behavior: "smooth" }); }
        }}><RotateCcw aria-hidden="true" className="size-4" />Start a new blank document</button>
      </div>
    </Modal>
  </div>} />;
}
