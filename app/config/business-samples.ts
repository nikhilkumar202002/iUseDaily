import { blankDocument, blankItem, type BusinessDocument } from "../../src/components/tools/processors/business/document";
import { encodeDelimited } from "../../src/components/tools/processors/tabular/delimited";

const headers = [
  "product_name", "sku", "barcode_value", "barcode_type", "price", "mrp",
  "currency", "batch_number", "manufacturing_date", "expiry_date", "copies",
];
const stock = [
  ["Demo notebook", "00123", "00123", "Code 128", "4.50", "", "USD", "DEMO-A", "", "", "2"],
  ["Demo cable ties", "00456", "00456", "Code 128", "2.25", "", "USD", "DEMO-A", "", "", "1"],
];

export const sampleLabelRows = [headers, ...stock];
export const sampleInventoryCsv = encodeDelimited([
  ...sampleLabelRows,
  ["Demo notebook", "00123", "00123", "Code 128", "5.00", "", "USD", "DEMO-B", "", "", "3"],
]);

export const sampleQuotation: BusinessDocument = {
  ...blankDocument,
  type: "Quotation",
  company: { ...blankDocument.company, name: "Example Workshop Supplies" },
  customer: { ...blankDocument.customer, name: "Demo Training Studio" },
  details: {
    ...blankDocument.details, number: "DEMO-042", issue: "2026-12-14", due: "2026-12-28", valid: "2026-12-28",
    notes: "Synthetic sample for practice. No payment is due.",
  },
  items: stock.map(([name, sku, , , price, , , , , , quantity]) => ({ ...blankItem, name, sku, price, quantity })),
};
