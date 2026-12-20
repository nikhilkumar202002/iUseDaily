import { tools } from "@/app/config/tools";
import type { ToolMetadata } from "@/app/components/tool-detail";

export const metadata: ToolMetadata = {
  ...tools.find(({ id }) => id === "barcode-label-studio")!,
  heading: "Bulk Barcode & Product Label Maker",
  categoryHref: "/categories/business", badge: "", features: [],
  privacyNote: "Products, SKUs, logos and labels stay in your browser. Saved presets hold label settings only.",
  relatedTools: tools.filter(({ id }) => ["document-generator", "excel-csv-cleaner", "qr-generator", "product-image-studio"].includes(id)),
  instructions: [
    { step: 1, title: "Enter a code or import products", description: "Choose a barcode format and enter your product identifier, or map columns from a workbook, CSV, TSV or paste." },
    { step: 2, title: "Design and check a product label", description: "Confirm each SKU maps to the intended barcode value and copies. Choose a template and physical size, then check barcode width, contrast and text." },
    { step: 3, title: "Export and check the result", description: "Download individual SVG or PNG labels, a batch ZIP, or an actual-size vector PDF. Print and scan a proof." },
  ],
  faqs: [
    { question: "Which barcode formats can I generate?", answer: "Code 128, Code 39, EAN-13, EAN-8, UPC-A, ITF-14 and QR Code. Code 128 is useful for many internal inventory identifiers." },
    { question: "Does a barcode image assign an official product identifier?", answer: "No. Use the GTIN assigned to the corresponding product. Check-digit calculations verify the digits mathematically." },
    { question: "Can I make barcode labels from Excel?", answer: "Yes. Import XLSX, CSV or TSV and map the barcode value, format and product columns. Invalid rows remain in the validation report." },
    { question: "Can I print on a partially used sheet?", answer: "Choose the paper size, label size and gaps. Set the first free position, counting from the top left across each row." },
    { question: "How do I print thermal labels?", answer: "Choose Single label or Continuous roll and matching media dimensions. Print the PDF at Actual size or 100% with printer scaling turned off." },
    { question: "Are shipping-reference labels carrier labels?", answer: "The template is for your own shipping references. Use your carrier's service when you need an official shipping label." },
    { question: "How can I verify labels before printing a whole batch?", answer: "Print one sheet or a few labels at Actual size, then check alignment and scan several codes with your intended scanner." },
    { question: "What should I do if some spreadsheet rows fail?", answer: "Review the row errors, fix invalid values or missing mappings, and regenerate only after checking the preview." },
    { question: "How can I keep zeros at the start of a barcode value?", answer: "Store the source identifier as text before import. A number stored without its leading zeros cannot reliably recover them later." },
    { question: "Can I reuse a label design for another batch?", answer: "Yes. Save the label design settings as a preset in your browser. Set the sheet margins and starting slot again for the new print job." },
  ],
};
