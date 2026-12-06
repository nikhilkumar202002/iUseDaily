
import {
  FileText,
  Table2,
  Barcode,
  BriefcaseBusiness,
  FileImage,
  Type,
  Calculator,
  QrCode,
  ShieldCheck,
  Files,
  Image,
  Scissors,
  Eraser,
  PackageOpen,
  RefreshCw,
  RotateCw,
  FileOutput,
  FileInput,
  FileLock,
  FilePlus,
  FileMinus,
  FilePenLine,
  CaseSensitive,
  Copy,
  GitCompare,
  CalendarDays,
  Percent,
  Cake,
  Scale,
  Tag,
  Receipt,
  Wallet,
  Clock,
  KeyRound,
  CodeXml,
  type LucideIcon,
} from "lucide-react";
import { developerPath, developerTools } from "./developer-tools";

export type ToolCategory =
  | "PDF"
  | "Image"
  | "Text"
  | "Calculators"
  | "Other"
  | "Data"
  | "Business"
  | "Developer";

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  href: string;
  icon: LucideIcon;
  popular?: boolean;
  featured?: boolean;
  seo?: { title: string; description?: string; locale?: "en-IN" };
}

export const categories = [
  {
    id: "all",
    href: "/tools",
    name: "All Tools",
    icon: Files,
  },
  {
    id: "PDF",
    href: "/categories/pdf",
    name: "PDF Tools",
    icon: FileText,
  },
  {
    id: "Image",
    href: "/categories/image",
    name: "Image Tools",
    icon: FileImage,
  },
  {
    id: "Text",
    href: "/categories/text",
    name: "Text Tools",
    icon: Type,
  },
  {
    id: "Calculators",
    href: "/categories/calculators",
    name: "Calculators",
    icon: Calculator,
  },
  {
    id: "Other",
    href: "/categories/everyday",
    name: "Everyday Utilities",
    icon: QrCode,
  },
  { id: "Data", href: "/categories/data", name: "Data Tools", icon: Table2 },
  { id: "Business", href: "/categories/business", name: "Business Tools", icon: BriefcaseBusiness },
  { id: "Developer", href: "/categories/developer", name: "Developer Tools", icon: CodeXml },
] as const;

export const tools: Tool[] = [
  {
    id: "barcode-label-studio", name: "Smart Barcode & Label Studio", category: "Business", icon: Barcode,
    href: "/tools/business/barcode-label-studio",
    description: "Generate product barcodes, QR codes, price tags and printable labels individually or in bulk.",
    seo: {
      title: "Free Barcode Generator & Bulk Label Maker",
      description: "Generate product barcodes, QR codes, SKU labels and price tags online. Import Excel data and create printable barcode label sheets in bulk.",
    },
  },
  {
    id: "document-generator", name: "Instant Business Document Generator", category: "Business", icon: Receipt,
    href: "/tools/business/document-generator",
    description: "Create professional invoices, quotations, estimates, receipts and other business documents with instant PDF export.",
    seo: {
      title: "Free Invoice, Quotation & Business Document Generator",
      description: "Create professional invoices, quotations, estimates, purchase orders and receipts online. Customize your branding and download ready-to-use PDFs.",
    },
  },
  {
    id: "excel-csv-cleaner", name: "Excel & CSV Data Cleaner", category: "Data", icon: Table2,
    href: "/tools/data/excel-csv-cleaner",
    description: "Clean spreadsheets, remove duplicates, validate records and transform Excel or CSV data directly in your browser.",
    seo: {
      title: "Free Excel & CSV Data Cleaner Online",
      description: "Remove duplicate records, clean spreadsheet data, validate emails and transform Excel or CSV files securely in your browser.",
    },
  },
  // PDF TOOLS
  {
    id: "pdf-merge",
    name: "Merge PDF",
    description: "Combine multiple PDF files into one document.",
    category: "PDF",
    href: "/tools/pdf/merge",
    icon: Files,
    popular: true,
    featured: true,
  },
  {
    id: "pdf-split",
    name: "Split PDF",
    description: "Separate pages from a PDF document.",
    category: "PDF",
    href: "/tools/pdf/split",
    icon: Scissors,
  },
  {
    id: "pdf-compress",
    name: "Compress PDF",
    description: "Reduce PDF file size with ease.",
    category: "PDF",
    href: "/tools/pdf/compress",
    icon: FileMinus,
    popular: true,
  },
  {
    id: "pdf-rotate",
    name: "Rotate PDF",
    description: "Rotate PDF pages to the correct orientation.",
    category: "PDF",
    href: "/tools/pdf/rotate",
    icon: RotateCw,
  },
  {
    id: "pdf-to-image",
    name: "PDF to Image",
    description: "Convert PDF pages into image files.",
    category: "PDF",
    href: "/tools/pdf/to-image",
    icon: FileImage,
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    description: "Convert multiple JPG, PNG and WebP images into one PDF online for free. Reorder images, customize page size and margins, and download your PDF securely.",
    seo: { title: "Images to PDF Converter – Convert Multiple Images Free" },
    category: "PDF",
    href: "/tools/pdf/from-image",
    icon: FilePlus,
  },
  {
    id: "pdf-to-text",
    name: "PDF to Text",
    description: "Extract readable text from PDF files.",
    category: "PDF",
    href: "/tools/pdf/to-text",
    icon: FileOutput,
  },
  {
    id: "pdf-protect",
    name: "Protect PDF",
    description: "Add password protection to your PDF.",
    category: "PDF",
    href: "/tools/pdf/protect",
    icon: FileLock,
  },

  // IMAGE TOOLS
  {
    id: "image-compress",
    name: "Image Compressor",
    description: "Reduce image size while preserving quality.",
    category: "Image",
    href: "/tools/image/compress",
    icon: FileImage,
    popular: true,
    featured: true,
  },
  {
    id: "image-resize",
    name: "Image Resizer",
    description: "Resize images to your preferred dimensions.",
    category: "Image",
    href: "/tools/image/resize",
    icon: Image,
  },
  {
    id: "image-crop",
    name: "Image Cropper",
    description: "Crop images to the perfect dimensions.",
    category: "Image",
    href: "/tools/image/crop",
    icon: Scissors,
  },
  {
    id: "image-convert",
    name: "Image Converter",
    description: "Convert images between popular formats.",
    category: "Image",
    href: "/tools/image/convert",
    icon: RefreshCw,
  },
  {
    id: "image-rotate",
    name: "Image Rotator",
    description: "Rotate and flip your images.",
    category: "Image",
    href: "/tools/image/rotate",
    icon: RotateCw,
  },
  {
    id: "image-base64",
    name: "Image to Base64",
    description: "Convert images into Base64 encoded text.",
    category: "Image",
    href: "/tools/image/base64",
    icon: FileInput,
  },

  {
    id: "image-background-remover",
    name: "Background Remover",
    description: "Remove image backgrounds automatically with our free AI background remover. Create transparent PNG images from JPG, PNG and WebP directly in your browser.",
    category: "Image",
    href: "/tools/image/background-remover",
    icon: Eraser,
    seo: { title: "Free AI Background Remover – Transparent PNG" },
  },

  {
    id: "product-image-studio",
    name: "Bulk Product Image Studio",
    description: "Remove backgrounds, resize, compress, watermark and rename multiple product images in one workspace.",
    category: "Image",
    href: "/tools/image/product-image-studio",
    icon: PackageOpen,
    seo: {
      title: "Free Bulk Product Image Editor & Studio",
      description: "Prepare multiple product images at once. Remove backgrounds, resize, compress, watermark and rename e-commerce photos in one free browser-based workspace.",
    },
  },

  // TEXT TOOLS
  {
    id: "word-counter",
    name: "Word Counter",
    description: "Count words, characters and sentences.",
    category: "Text",
    href: "/tools/text/word-counter",
    icon: Type,
    popular: true,
    featured: true,
  },
  {
    id: "character-counter",
    name: "Character Counter",
    description: "Count characters with and without spaces.",
    category: "Text",
    href: "/tools/text/character-counter",
    icon: FileText,
  },
  {
    id: "case-converter",
    name: "Case Converter",
    description: "Change text to uppercase, lowercase and more.",
    category: "Text",
    href: "/tools/text/case-converter",
    icon: CaseSensitive,
  },
  {
    id: "duplicate-lines",
    name: "Remove Duplicate Lines",
    description: "Find and remove repeated lines from text.",
    category: "Text",
    href: "/tools/text/remove-duplicates",
    icon: Copy,
  },
  {
    id: "text-compare",
    name: "Text Compare",
    description: "Compare two text documents side by side.",
    category: "Text",
    href: "/tools/text/compare",
    icon: GitCompare,
  },
  {
    id: "lorem-ipsum",
    name: "Lorem Ipsum Generator",
    description: "Generate placeholder text for your projects.",
    category: "Text",
    href: "/tools/text/lorem-ipsum",
    icon: FilePenLine,
  },

  // CALCULATORS
  {
    id: "percentage",
    name: "Percentage Calculator",
    description: "Calculate percentages quickly and easily.",
    category: "Calculators",
    href: "/tools/calculators/percentage",
    icon: Percent,
    popular: true,
  },
  {
    id: "age",
    name: "Age Calculator",
    description: "Calculate your exact age from your birth date.",
    category: "Calculators",
    href: "/tools/calculators/age",
    icon: Cake,
  },
  {
    id: "bmi",
    name: "BMI Calculator",
    description: "Calculate your body mass index.",
    category: "Calculators",
    href: "/tools/calculators/bmi",
    icon: Scale,
  },
  {
    id: "discount",
    name: "Discount Calculator",
    description: "Calculate discounts and final prices.",
    category: "Calculators",
    href: "/tools/calculators/discount",
    icon: Tag,
  },
  {
    id: "gst",
    name: "GST Calculator",
    description: "Calculate Indian GST in rupees. Add GST to a base amount or find the tax included in a total using a rate you enter.",
    category: "Calculators",
    href: "/tools/calculators/gst",
    icon: Receipt,
    seo: { title: "India GST Calculator – Add or Remove GST in INR", locale: "en-IN" },
  },
  {
    id: "loan-emi",
    name: "Loan EMI Calculator",
    description: "Estimate monthly loan payments, total interest, and your repayment schedule in INR, USD, EUR, and other supported currencies.",
    category: "Calculators",
    href: "/tools/calculators/loan-emi",
    icon: Wallet,
  },
  {
    id: "date-difference",
    name: "Date Difference Calculator",
    description: "Find the duration between two dates.",
    category: "Calculators",
    href: "/tools/calculators/date-difference",
    icon: CalendarDays,
  },

  // OTHER TOOLS
  {
    id: "qr-generator",
    name: "QR Code Generator",
    description: "Create QR codes from text or website links.",
    category: "Other",
    href: "/tools/other/qr-generator",
    icon: QrCode,
    popular: true,
  },
  {
    id: "password-generator",
    name: "Password Generator",
    description: "Generate secure random passwords.",
    category: "Other",
    href: "/tools/other/password-generator",
    icon: ShieldCheck,
  },
  {
    id: "time-converter",
    name: "Time Converter",
    description: "Convert between India Standard Time (IST), UTC, and other time zones for a selected date and time.",
    category: "Other",
    href: "/tools/other/time-converter",
    icon: Clock,
  },
  {
    id: "password-checker",
    name: "Password Strength Checker",
    description: "Check the strength of a password.",
    category: "Other",
    href: "/tools/other/password-checker",
    icon: KeyRound,
  },
  // DEVELOPER TOOLS
  ...developerTools.map(({ id, name, description, slug, icon, seoTitle, seoDescription }): Tool => ({
    id, name, description, category: "Developer", href: developerPath(slug), icon,
    seo: { title: seoTitle, description: seoDescription },
  })),
];
