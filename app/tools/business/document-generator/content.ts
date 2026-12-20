import { tools } from "@/app/config/tools";
import type { ToolMetadata } from "@/app/components/tool-detail";

export const metadata: ToolMetadata = {
  ...tools.find(({ id }) => id === "document-generator")!,
  heading: "Invoice & Quotation PDF Generator",
  categoryHref: "/categories/business", badge: "", features: [],
  privacyNote: "Document details stay in your browser. Save a draft or company profile only if you want this browser to keep a local copy.",
  relatedTools: tools.filter(({ id }) => ["barcode-label-studio", "excel-csv-cleaner", "pdf-merge", "pdf-protect"].includes(id)),
  instructions: [
    { step: 1, title: "Choose the document", description: "Choose Quotation to set a validity date or Invoice to record an amount due. Load the fictional quotation if you want to practice first." },
    { step: 2, title: "Enter details and review totals", description: "Add parties, line items and any discounts or taxes you have determined are applicable. Choose a template and paper size." },
    { step: 3, title: "Review the PDF", description: "Check each page, then download, print or export your editable draft." },
  ],
  faqs: [
    { question: "Can I make an invoice for free?", answer: "Yes. Create an invoice or proforma invoice in your browser without an account and download the PDF." },
    { question: "How do tax and discounts work?", answer: "Line discounts apply first. The document discount is allocated across discounted lines. The chosen method extracts included tax or adds exclusive tax. Charges and rounding apply after tax." },
    { question: "Does choosing GST or VAT determine my tax obligations?", answer: "Tax labels and rates reflect your selections. Confirm applicable rates, taxable charges, numbering and documentation rules for your jurisdiction." },
    { question: "Can I save a company profile or draft?", answer: "Yes. Open the local storage controls and save explicitly. Editable JSON is available for backups. Keep these files private if they include banking details or customer contacts." },
    { question: "Does changing currency convert amounts?", answer: "Currency sets the display and decimal precision. Prices and amounts retain the values you enter." },
    { question: "Can a document span multiple pages?", answer: "Yes. Item headings repeat when a table continues, pages are numbered, and the PDF retains selectable text." },
    { question: "Can I create a quotation as well as an invoice?", answer: "Yes. Choose the document type before entering your items, validity date or other details for that document." },
    { question: "Can I keep an editable version after downloading the PDF?", answer: "Export an editable JSON backup or save a local draft. Treat the backup as confidential if it includes customer or payment information." },
    { question: "What happens to a draft on a shared computer?", answer: "A saved draft is kept in that browser profile. Use the tool’s delete controls when you finish on a device you share." },
    { question: "Does exporting an invoice email it to the customer?", answer: "No. Download the PDF, check it, then share it using your usual workflow." },
  ],
};
