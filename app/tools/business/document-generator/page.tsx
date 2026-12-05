"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { z } from "zod";
import { ToolPageLayout } from "@/app/components/tool-detail";
import { ArtField } from "@/app/components/tools/business/art-field";
import { buttonClass, cardClass, CheckField, DownloadLink, fieldClass, hintClass, primaryClass, safeFilename, Section, SelectField, Tabs, TextField, useFileResult } from "@/app/components/tools/business/controls";
import { LocalPresets } from "@/app/components/tools/business/local-presets";
import { PdfPreview } from "@/app/components/tools/business/pdf-preview";
import { TableImporter } from "@/app/components/tools/business/table-importer";
import { blankDocument, blankItem, calculateDocument, companySchema, currencies, documentFields, documentIssue, documentNumber, documentSchema, documentTypes, templates, type BusinessDocument, type DocumentItem } from "@/src/components/tools/processors/business/document";
import { metadata } from "./content";

const choices = <T extends string>(values: readonly T[]) => values.map((value) => [value, value] as const);
const packageSchema = z.object({ version: z.literal(1), document: documentSchema });

function Grid({ children }: { children: ReactNode }) { return <div className="grid gap-3 sm:grid-cols-2">{children}</div>; }

function EditableFields<T extends object>({ value, fields, onChange }: {
  value: T; fields: [keyof T, string, ("area" | "date")?][]; onChange: (key: keyof T, value: string) => void;
}) {
  return <Grid>{fields.map(([key, label, mode]) => <TextField key={String(key)} label={label} value={String(value[key])} type={mode === "date" ? "date" : undefined}
    multiline={mode === "area"} max={mode === "area" ? 1600 : key === "prefix" ? 20 : 160} onChange={(input) => onChange(key, input)} />)}</Grid>;
}

function Amount({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="grid gap-1 text-sm font-medium">{label}<input inputMode="decimal" className={fieldClass} value={value} maxLength={15} onChange={(event) => onChange(event.target.value)} /></label>;
}

function DocumentEditor({ doc, onChange }: { doc: BusinessDocument; onChange: (doc: BusinessDocument) => void }) {
  const [message, setMessage] = useState("");
  const fields = documentFields[doc.type];
  const receipt = doc.type === "Payment receipt", delivery = doc.type === "Delivery note";
  function update<K extends "details" | "company" | "customer" | "accounting" | "receipt" | "style">(group: K, update: Partial<BusinessDocument[K]>) {
    onChange({ ...doc, [group]: { ...doc[group], ...update } });
  }
  function patchItem(index: number, patch: Partial<DocumentItem>) {
    onChange({ ...doc, items: doc.items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  }
  function swap(index: number, target: number) {
    const items = [...doc.items]; [items[index], items[target]] = [items[target], items[index]];
    onChange({ ...doc, items });
  }
  let totals: ReturnType<typeof calculateDocument> | undefined;
  try { if (documentSchema.safeParse(doc).success) totals = calculateDocument(doc); } catch { /* Preview displays calculation errors. */ }
  return <div className="grid min-w-0 gap-4">
    <div className={cardClass}><SelectField label="Document type" value={doc.type} choices={choices(documentTypes)} onChange={(type) => onChange({ ...doc, type })} /></div>
    <Section title="Document details" open>
      <EditableFields value={doc.details} onChange={(key, value) => update("details", { [key]: value })} fields={[
        ["heading", "Custom document heading"], ["prefix", "Document number prefix"], ["number", "Document number"], ["issue", "Issue date", "date"],
        ...(fields.due ? [["due", "Due date", "date"] as const] : []).map((entry) => [...entry] as ["due", string, "date"]),
        ...(fields.valid ? [["valid", "Validity date", "date"] as ["valid", string, "date"]] : []), ["reference", "Reference number"],
        ...(fields.order ? [["purchaseOrder", "Purchase order reference"] as ["purchaseOrder", string]] : []),
        ...(fields.payment ? [["paymentTerms", "Payment terms", "area"] as ["paymentTerms", string, "area"]] : []),
        ...(fields.delivery ? [["deliveryTerms", "Delivery terms", "area"] as ["deliveryTerms", string, "area"]] : []),
        ["notes", "Notes", "area"], ["terms", "Terms and conditions", "area"],
      ]} />
      <p className={hintClass}>Enter the number from the sequence you maintain for your business. Numbers entered here are not checked for uniqueness and are not issued from a legally sequential register.</p>
    </Section>
    <Section title={doc.type === "Purchase order" ? "Buyer" : "Company information"} open>
      <EditableFields value={doc.company} onChange={(key, value) => update("company", { [key]: value })} fields={[
        ["name", "Company name"], ["address", "Business address", "area"], ["country", "Country"], ["email", "Company email"], ["phone", "Company phone"],
        ["website", "Website"], ["taxId", "Company tax registration number"], ["registration", "Company registration number"],
        ...(fields.payment ? [["bank", "Bank account details", "area"], ["payment", "Payment instructions", "area"]] as ["bank" | "payment", string, "area"][] : []),
      ]} />
      <Grid><ArtField label="Company logo" value={doc.company.logo} onChange={(logo) => update("company", { logo })} />
        <ArtField label="Signature image" value={doc.company.signature} onChange={(signature) => update("company", { signature })} /></Grid>
    </Section>
    <Section title={doc.type === "Purchase order" ? "Supplier" : "Customer information"}>
      <EditableFields value={doc.customer} onChange={(key, value) => update("customer", { [key]: value })} fields={[
        ["name", "Customer name"], ["company", "Customer company"], ["billing", "Billing address", "area"],
        ...(fields.delivery ? [["shipping", "Shipping address", "area"] as ["shipping", string, "area"]] : []),
        ["email", "Customer email"], ["phone", "Customer phone"], ["taxId", "Customer tax registration number"], ["contact", "Contact person"],
      ]} />
      {fields.delivery && <button type="button" className={buttonClass} onClick={() => update("customer", { shipping: doc.customer.billing })}>Copy billing address to shipping</button>}
    </Section>
    {receipt ? <Section title="Payment information" open>
      <Grid><Amount label="Amount received" value={doc.receipt.amount} onChange={(amount) => update("receipt", { amount })} />
        <SelectField label="Currency" value={doc.accounting.currency} choices={choices(currencies)} onChange={(currency) => update("accounting", { currency })} /></Grid>
      <EditableFields value={doc.receipt} onChange={(key, value) => update("receipt", { [key]: value })} fields={[["paymentDate", "Payment date", "date"], ["method", "Payment method"], ["transaction", "Transaction reference"]]} />
    </Section> : <>
      <Section title="Line items" open>
        {doc.items.map((item, index) => <fieldset key={index} className="grid gap-3 rounded-xl border border-border p-3">
          <legend className="px-1 text-sm font-semibold">Item {index + 1}</legend>
          <EditableFields value={item} onChange={(key, value) => patchItem(index, { [key]: value })} fields={[["name", "Item name"], ["sku", "SKU or service code"], ["unit", "Unit"], ["description", "Item description", "area"]]} />
          <Grid><Amount label="Quantity" value={item.quantity} onChange={(quantity) => patchItem(index, { quantity })} />
            {!delivery && <>
              <Amount label="Unit price" value={item.price} onChange={(price) => patchItem(index, { price })} />
              <SelectField label="Line discount type" value={item.discountMode} choices={choices(["None", "Fixed", "Percent"] as const)} onChange={(discountMode) => patchItem(index, { discountMode })} />
              {item.discountMode !== "None" && <Amount label="Line discount" value={item.discount} onChange={(discount) => patchItem(index, { discount })} />}
              <Amount label="Tax rate (%)" value={item.tax} onChange={(tax) => patchItem(index, { tax })} />
              {totals?.lines[index] && <p className={hintClass}>Line total {totals.format(totals.lines[index].total)}</p>}
            </>}
          </Grid>
          <div className="flex flex-wrap gap-2">
            <button className={buttonClass} type="button" aria-label={`Move item ${index + 1} up`} disabled={!index} onClick={() => swap(index, index - 1)}>Move up</button>
            <button className={buttonClass} type="button" aria-label={`Move item ${index + 1} down`} disabled={index === doc.items.length - 1} onClick={() => swap(index, index + 1)}>Move down</button>
            <button className={buttonClass} type="button" disabled={doc.items.length >= 100} onClick={() => onChange({ ...doc, items: [...doc.items.slice(0, index + 1), { ...item }, ...doc.items.slice(index + 1)] })}>Duplicate item {index + 1}</button>
            <button className={buttonClass} type="button" onClick={() => onChange({ ...doc, items: doc.items.filter((_, i) => i !== index) })}>Remove item {index + 1}</button>
          </div>
        </fieldset>)}
        <button className={buttonClass} type="button" disabled={doc.items.length >= 100} onClick={() => onChange({ ...doc, items: [...doc.items, { ...blankItem }] })}>Add item</button>
        <details><summary className="cursor-pointer text-sm font-medium">Import item CSV or TSV</summary>
          <p className={`my-2 ${hintClass}`}>Use headers name, description, sku, quantity, unit, price and tax. Imported items append to your list, up to 100 total.</p>
          <TableImporter label="Choose item CSV or TSV" allowXlsx={false} onImport={(table) => {
            const [header, ...rows] = table.sheets[0].rows;
            const keys = header?.map((value) => value.trim().toLowerCase()) ?? [];
            if (!keys.includes("name")) { setMessage("The file needs a name column."); return; }
            const items = rows.filter((row) => row.some((value) => value.trim())).map((row) => ({
              ...blankItem, ...Object.fromEntries(["name", "description", "sku", "quantity", "unit", "price", "tax"]
                .filter((key) => keys.includes(key)).map((key) => [key, row[keys.indexOf(key)] ?? ""])),
            }));
            const existing = doc.items.length === 1 && !doc.items[0].name && !doc.items[0].description ? [] : doc.items;
            const updated = documentSchema.safeParse({ ...doc, items: [...existing, ...items] });
            if (!items.length || !updated.success) { setMessage("Check the 100-item limit, text lengths and numeric fields, then try again."); return; }
            onChange(updated.data); setMessage(`Imported ${items.length} items.`);
          }} />
          <p role="status" className={hintClass}>{message}</p>
        </details>
      </Section>
      {!delivery && <Section title="Currency, discounts and tax">
        <Grid>
          <SelectField label="Currency" value={doc.accounting.currency} choices={choices(currencies)} onChange={(currency) => update("accounting", { currency })} />
          <SelectField label="Tax pricing" value={doc.accounting.pricing} choices={choices(["Exclusive", "Inclusive"] as const)} onChange={(pricing) => update("accounting", { pricing })} />
          <SelectField label="Tax label" value={doc.accounting.taxMode} choices={choices(["GST", "VAT", "Sales tax", "Custom", "CGST + SGST", "IGST"] as const)} onChange={(taxMode) => update("accounting", { taxMode })} />
          {doc.accounting.taxMode === "Custom" && <TextField label="Custom tax label" value={doc.accounting.taxLabel} max={28} onChange={(taxLabel) => update("accounting", { taxLabel })} />}
          <SelectField label="Document discount type" value={doc.accounting.discountMode} choices={choices(["None", "Fixed", "Percent"] as const)} onChange={(discountMode) => update("accounting", { discountMode })} />
          {doc.accounting.discountMode !== "None" && <Amount label="Document discount" value={doc.accounting.discount} onChange={(discount) => update("accounting", { discount })} />}
          <Amount label="Shipping or additional charges" value={doc.accounting.shipping} onChange={(shipping) => update("accounting", { shipping })} />
          <Amount label="Rounding adjustment" value={doc.accounting.rounding} onChange={(rounding) => update("accounting", { rounding })} />
          <Amount label="Amount paid" value={doc.accounting.paid} onChange={(paid) => update("accounting", { paid })} />
        </Grid>
        <p className={hintClass}>Line discounts apply before the document discount and tax. Charges and rounding apply after tax. CGST and SGST split the entered aggregate line tax rate equally before any minor-unit remainder. Currency controls formatting without conversion.</p>
      </Section>}
    </>}
    <Section title="Template and page options">
      <Grid>
        <SelectField label="Template" value={doc.style.template} choices={choices(templates)} onChange={(template) => update("style", { template })} />
        <SelectField label="Page size" value={doc.style.paper} choices={choices(["A4", "A5", "US Letter"] as const)} onChange={(paper) => update("style", { paper })} />
        <label className="grid gap-1 text-sm font-medium">Brand colour<input className={fieldClass} type="color" value={doc.style.color} onChange={(event) => update("style", { color: event.target.value })} /></label>
        <TextField label="Footer text" value={doc.style.footer} max={100} onChange={(footer) => update("style", { footer })} />
        <SelectField label="Logo placement" value={doc.style.logoPosition} choices={choices(["Left", "Right"] as const)} onChange={(logoPosition) => update("style", { logoPosition })} />
        <SelectField label="Signature placement" value={doc.style.signaturePosition} choices={choices(["Left", "Right"] as const)} onChange={(signaturePosition) => update("style", { signaturePosition })} />
        <CheckField label="Show item codes" checked={doc.style.showCodes} onChange={(showCodes) => update("style", { showCodes })} />
        <CheckField label="Show tax breakdown" checked={doc.style.showTax} onChange={(showTax) => update("style", { showTax })} />
        <CheckField label="Show payment terms and breakdown" checked={doc.style.showPayment} onChange={(showPayment) => update("style", { showPayment })} />
      </Grid>
    </Section>
    <LocalPresets title="Company profile" storageKey="iusedaily.document-company.v1" schema={companySchema} value={doc.company}
      onLoad={(company) => onChange({ ...doc, company })} note="Choose Save to keep this profile, including any banking details and signature, in this browser. Device storage can be cleared." />
    <LocalPresets title="Document draft" storageKey="iusedaily.document-drafts.v1" schema={documentSchema} value={doc} onLoad={onChange}
      note="Save only documents you want to keep on this device. A draft includes customer and banking details. Browser storage can be cleared and is accessible to others using this profile." />
  </div>;
}

export default function DocumentPage() {
  const [doc, setDoc] = useState(blankDocument);
  const [mode, setMode] = useState<"editor" | "preview">("editor");
  const [artifact, setArtifact] = useState<{ doc: BusinessDocument; file: File; url: string }>();
  const [fault, setFault] = useState<{ doc: BusinessDocument; message: string }>();
  const [status, setStatus] = useState("");
  const [revision, setRevision] = useState(0);
  const json = useFileResult();
  const issue = useMemo(() => {
    const error = documentIssue(doc);
    if (error) return error;
    try { calculateDocument(doc); return ""; }
    catch (cause) { return (cause as Error).message; }
  }, [doc]);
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
  function update(next: BusinessDocument) { setDoc(next); json.clear(); setStatus(""); }
  async function readJson(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2 * 1024 ** 2) throw new Error("Choose an editable JSON file under 2 MiB.");
      update(packageSchema.parse(JSON.parse(await file.text())).document);
      setStatus("Editable document imported.");
    } catch { setStatus("Could not import this file. Choose a valid version 1 document JSON under 2 MiB."); }
  }
  return <ToolPageLayout tool={metadata} workspaceContent={<div className="grid gap-4">
    <div className="lg:hidden"><Tabs label="Document workspace" value={mode} onChange={setMode} tabs={[["editor", "Editor"], ["preview", "Preview"]]} /></div>
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[1fr_0.95fr]">
      <div className={mode === "editor" ? "min-w-0" : "hidden min-w-0 lg:block"}><DocumentEditor doc={doc} onChange={update} /></div>
      <aside aria-label="Document preview" className={`${mode === "preview" ? "grid" : "hidden lg:grid"} min-w-0 gap-3 lg:sticky lg:top-20`}>
        <section className={cardClass}>
          <h2 className="font-semibold">PDF preview</h2>
          <div className="flex flex-wrap gap-2">
            {ready ? <>
              <a className={primaryClass} href={ready.url} download={name}>Download PDF</a>
              <a className={buttonClass} href={ready.url} target="_blank" rel="noopener noreferrer">Open print preview</a>
            </> : <p className={hintClass} role="status">{issue || (fault?.doc === doc ? fault.message : "Preparing preview…")}</p>}
            {!ready && !issue && fault?.doc === doc && <button className={buttonClass} type="button" onClick={() => { setFault(undefined); setRevision(revision + 1); }}>Retry preview</button>}
          </div>
          {ready && <PdfPreview file={ready.file} />}
        </section>
        <Section title="Editable file and reset">
          <button className={buttonClass} type="button" onClick={() => {
            if (!documentSchema.safeParse(doc).success) { setStatus("Check the text lengths, dates and numeric fields before exporting."); return; }
            json.ready(new Blob([JSON.stringify({ version: 1, document: doc }, null, 2)], { type: "application/json" }), safeFilename(name, "json"));
          }}>Prepare editable JSON</button>
          <DownloadLink result={json.result} label="Download editable JSON" />
          <label className="grid gap-1 text-sm font-medium">Import editable JSON<input className={fieldClass} type="file" accept=".json,application/json" onChange={(event) => { void readJson(event.target.files?.[0]); event.target.value = ""; }} /></label>
          <button className={buttonClass} type="button" onClick={() => { if (window.confirm("Reset this document to its initial values?")) update(blankDocument); }}>Reset document</button>
          <p className={hintClass} role="status">{status}</p>
        </Section>
      </aside>
    </div>
  </div>} />;
}
