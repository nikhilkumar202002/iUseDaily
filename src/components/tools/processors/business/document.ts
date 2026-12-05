import { z } from "zod";

export const currencies = ["INR", "USD", "EUR", "GBP", "AED", "SAR", "CAD", "AUD", "SGD"] as const;
export const documentTypes = ["Invoice", "Quotation", "Estimate", "Purchase order", "Delivery note", "Payment receipt", "Proforma invoice"] as const;
export const templates = ["Minimal", "Modern", "Corporate"] as const;
const text = z.string().max(160);
const area = z.string().max(1600);
const amount = z.string().regex(/^(?:\d{0,9}(?:\.\d{0,4})?)$/);
const signedAmount = z.string().regex(/^-?(?:\d{0,6}(?:\.\d{0,4})?)$/);
const iso = z.string().refine((value) => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
});
const art = z.string().max(350_000).regex(/^(?:data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2})?$/);
const discount = z.enum(["None", "Fixed", "Percent"]);
export const companySchema = z.object({
  name: text, address: area, country: text, email: text, phone: text, website: text,
  taxId: text, registration: text, bank: area, payment: area, logo: art, signature: art,
});
const customerSchema = z.object({
  name: text, company: text, billing: area, shipping: area, email: text, phone: text, taxId: text, contact: text,
});
const itemSchema = z.object({
  name: text, description: area, sku: text, quantity: amount, unit: text, price: amount,
  discountMode: discount, discount: amount, tax: amount,
});
const receiptSchema = z.object({ amount, method: text, transaction: text, paymentDate: iso });
const detailsSchema = z.object({
  heading: text, prefix: text.max(20), number: text, issue: iso, due: iso, valid: iso, reference: text,
  purchaseOrder: text, paymentTerms: area, deliveryTerms: area, notes: area, terms: area,
});
const accountingSchema = z.object({
  currency: z.enum(currencies), pricing: z.enum(["Exclusive", "Inclusive"]), discountMode: discount,
  discount: amount, shipping: amount, rounding: signedAmount, paid: amount,
  taxMode: z.enum(["GST", "VAT", "Sales tax", "Custom", "CGST + SGST", "IGST"]), taxLabel: text.max(28),
});
const styleSchema = z.object({
  template: z.enum(templates), color: z.string().regex(/^#[\da-f]{6}$/i), paper: z.enum(["A4", "A5", "US Letter"]),
  logoPosition: z.enum(["Left", "Right"]), signaturePosition: z.enum(["Left", "Right"]),
  footer: text, showCodes: z.boolean(), showTax: z.boolean(), showPayment: z.boolean(),
});
export const documentSchema = z.object({
  type: z.enum(documentTypes), company: companySchema, customer: customerSchema, details: detailsSchema,
  accounting: accountingSchema, receipt: receiptSchema, style: styleSchema, items: z.array(itemSchema).max(100),
});
export type BusinessDocument = z.infer<typeof documentSchema>;
export type DocumentItem = z.infer<typeof itemSchema>;

export const documentFields = {
  Invoice: { due: true, valid: false, order: true, payment: true, delivery: true },
  Quotation: { due: false, valid: true, order: false, payment: true, delivery: true },
  Estimate: { due: false, valid: true, order: false, payment: true, delivery: true },
  "Purchase order": { due: false, valid: false, order: true, payment: true, delivery: true },
  "Delivery note": { due: false, valid: false, order: true, payment: false, delivery: true },
  "Payment receipt": { due: false, valid: false, order: false, payment: false, delivery: false },
  "Proforma invoice": { due: true, valid: true, order: true, payment: true, delivery: true },
} satisfies Record<typeof documentTypes[number], Record<string, boolean>>;

export const blankItem: DocumentItem = { name: "", description: "", sku: "", quantity: "1", unit: "", price: "", discountMode: "None", discount: "", tax: "" };

export const blankDocument: BusinessDocument = {
  type: "Invoice",
  company: { name: "", address: "", country: "", email: "", phone: "", website: "", taxId: "", registration: "", bank: "", payment: "", logo: "", signature: "" },
  customer: { name: "", company: "", billing: "", shipping: "", email: "", phone: "", taxId: "", contact: "" },
  details: { heading: "", prefix: "", number: "", issue: "", due: "", valid: "", reference: "", purchaseOrder: "", paymentTerms: "", deliveryTerms: "", notes: "", terms: "" },
  accounting: { currency: "USD", pricing: "Exclusive", discountMode: "None", discount: "", shipping: "", rounding: "", paid: "", taxMode: "GST", taxLabel: "" },
  receipt: { amount: "", method: "", transaction: "", paymentDate: "" },
  style: { template: "Minimal", color: "#2563EB", paper: "A4", logoPosition: "Left", signaturePosition: "Right", footer: "", showCodes: true, showTax: true, showPayment: true },
  items: [{ ...blankItem }],
};

const zero = BigInt(0);
const one = BigInt(1);
const two = BigInt(2);
const proportional = BigInt(1000000);
const quantityScale = BigInt(10000);

function units(value: string, precision: number) {
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = value.replace(/^-/, "").split(".");
  const raw = BigInt((whole || "0") + fraction.padEnd(precision, "0").slice(0, precision));
  const rounded = raw + (Number(fraction[precision] ?? 0) >= 5 ? one : zero);
  return negative ? -rounded : rounded;
}
function divide(amount: bigint, denominator: bigint): bigint {
  if (amount < zero) return -divide(-amount, denominator);
  return (amount * two + denominator) / (denominator * two);
}
function discountAmount(value: bigint, mode: "None" | "Fixed" | "Percent", input: string, precision: number) {
  if (mode === "None") return zero;
  const result = mode === "Percent" ? divide(value * units(input, 4), proportional) : units(input, precision);
  if (result > value || (mode === "Percent" && units(input, 4) > proportional)) throw new Error("A discount exceeds the amount available.");
  return result;
}

export function currencyFormatter(code: typeof currencies[number]) {
  const formatter = new Intl.NumberFormat("en", { style: "currency", currency: code, currencyDisplay: "code" });
  const precision = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  const places = BigInt(10) ** BigInt(precision);
  return { precision, format: (value: bigint) => {
    // Format exact whole units and substitute the exact fraction without converting a large total to Number.
    const magnitude = value < zero ? -value : value;
    const fraction = (magnitude % places).toString().padStart(precision, "0");
    return (value < zero ? "-" : "") + formatter.formatToParts(magnitude / places).map((part) => part.type === "fraction" ? fraction : part.value).join("");
  } };
}

export function calculateDocument(doc: BusinessDocument) {
  const { accounting: config, items } = doc;
  const { precision, format } = currencyFormatter(config.currency);
  const payment = units(doc.type === "Payment receipt" ? doc.receipt.amount : config.paid, precision);
  const initial = (doc.type === "Payment receipt" || doc.type === "Delivery note" ? [] : items).map((item) => {
    const gross = divide(units(item.quantity, 4) * units(item.price, precision + 2), quantityScale * BigInt(100));
    const discount = discountAmount(gross, item.discountMode, item.discount, precision);
    const rate = units(item.tax, 4);
    if (rate > proportional) throw new Error("Line tax rates must be between 0 and 100%.");
    return { gross, discount, base: gross - discount, rate };
  });
  const sum = (arr: bigint[]) => arr.reduce((acc, n) => acc + n, zero);
  const subtotal = sum(initial.map(({ gross }) => gross));
  const lineDiscount = sum(initial.map(({ discount }) => discount));
  const discounted = subtotal - lineDiscount;
  const documentDiscount = initial.length ? discountAmount(discounted, config.discountMode, config.discount, precision) : zero;
  let cumulative = zero;
  let allocated = zero;
  const lines = initial.map(({ base, rate, discount }) => {
    cumulative += base;
    const next = discounted ? divide(cumulative * documentDiscount, discounted) : zero;
    const adjusted = base - (next - allocated);
    allocated = next;
    const inclusive = config.pricing === "Inclusive";
    const tax = divide(adjusted * rate, proportional + (inclusive ? rate : zero));
    return { rate, discount, net: inclusive ? adjusted - tax : adjusted, tax, total: inclusive ? adjusted : adjusted + tax };
  });
  const shipping = initial.length ? units(config.shipping, precision) : zero;
  const rounding = initial.length ? units(config.rounding, precision) : zero;
  const tax = sum(lines.map(({ tax }) => tax));
  const total = doc.type === "Payment receipt" ? payment : sum(lines.map(({ total }) => total)) + shipping + rounding;
  if (total < zero) throw new Error("The rounding adjustment makes the document total negative.");
  const balance = total - payment;
  const taxLabel = config.taxMode === "Custom" ? config.taxLabel.trim() || "Tax" : config.taxMode;
  const taxTotals: [string, bigint][] = config.taxMode === "CGST + SGST"
    ? [["CGST", divide(tax, two)], ["SGST", tax - divide(tax, two)]]
    : [[taxLabel, tax]];
  return { subtotal, lineDiscount, documentDiscount, lines, tax, taxTotals, shipping, rounding, total, payment, balance, format,
    // Unit prices may carry more decimals than the currency. Those are shown exactly rather than rounded.
    unitPrice: (price: string) => !price ? format(zero) : (price.split(".")[1]?.length ?? 0) <= precision ? format(units(price, precision)) : `${config.currency} ${price}`,
  };
}

export function documentIssue(doc: BusinessDocument) {
  const parsed = documentSchema.safeParse(doc);
  if (!parsed.success) return "Check dates, amounts and text lengths. Use a decimal point and up to four decimal places.";
  if (!doc.company.name.trim()) return "Enter a company name before exporting.";
  if (doc.type === "Payment receipt") {
    if (!doc.receipt.method.trim() || !doc.receipt.paymentDate || !(Number(doc.receipt.amount) > 0)) return "Enter the payment date, method and amount received.";
  } else if (!doc.items.length || doc.items.some(({ name, quantity }) => !name.trim() || !(Number(quantity) > 0))) {
    return "Enter a name and positive quantity for every item.";
  }
  return "";
}

export function documentNumber({ details }: BusinessDocument) { return details.prefix + details.number; }
