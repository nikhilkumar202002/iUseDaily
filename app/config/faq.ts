import { categories, tools } from "./tools";

export const faqGroups = [
  {
    id: "general",
    title: "General Questions",
    entries: [
      {
        id: "about",
        question: "What is iUseDaily?",
        answer:
          "iUseDaily is a free online tools platform designed to simplify everyday digital tasks. It brings together PDF tools, image editing tools, text utilities, calculators, developer tools, business tools and data processing utilities in one convenient place.",
        link: { href: "/about", label: "About iUseDaily" },
      },
      {
        id: "free",
        question: "Is iUseDaily free to use?",
        answer:
          "Yes. iUseDaily offers free online tools for everyday personal, educational and professional tasks. You can access the currently available free tools directly through your web browser.",
        link: { href: "/tools", label: "Browse free tools" },
      },
      {
        id: "account",
        question: "Do I need to create an account to use iUseDaily?",
        answer:
          "No. You do not need to register, create an account or sign in to use the publicly available everyday tools on iUseDaily.",
      },
      {
        id: "tool-count",
        question: "How many free online tools are available on iUseDaily?",
        answer: `iUseDaily offers ${tools.length} free online tools across ${categories.length - 1} categories: PDF, image, text, calculators, everyday utilities, data, business and developer tools.`,
        link: { href: "/tools", label: "Explore the tool directory" },
      },
      {
        id: "audience",
        question: "Who can use iUseDaily?",
        answer:
          "iUseDaily is designed for students, teachers, software developers, graphic designers, freelancers, business owners, office workers, digital marketers and anyone looking to simplify everyday digital tasks.",
      },
      {
        id: "installation",
        question: "Can I use iUseDaily without downloading software?",
        answer:
          "Yes. iUseDaily is a browser-based platform. You can access its online tools without installing desktop software, mobile applications or browser extensions.",
      },
      {
        id: "availability",
        question: "Is iUseDaily available worldwide?",
        answer:
          "iUseDaily is designed for a global audience and can be accessed through supported web browsers wherever the website is available.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy, Security and File Processing",
    entries: [
      {
        id: "safety",
        question: "Is iUseDaily safe to use?",
        answer:
          "iUseDaily is designed with privacy-conscious, browser-based processing. Its local-processing tools perform operations directly on your device, reducing the need to transfer personal files to external servers. Users should always follow standard online security practices when handling sensitive information.",
      },
      {
        id: "uploads",
        question: "Are my files uploaded to a server?",
        answer:
          "The public tools process your files and text in your browser. The site still receives ordinary requests for pages and assets, such as the model used by the Background Remover.",
        link: { href: "/privacy", label: "Read the Privacy Policy" },
      },
      {
        id: "storage",
        question: "Does iUseDaily store my documents or images?",
        answer:
          "The public tools process documents and images on your device. Some tools can save profiles, drafts or presets in that browser when you choose a save action. Downloads are saved on your device through your browser.",
        link: { href: "/privacy", label: "Read about browser storage" },
      },
      {
        id: "confidential",
        question: "Can I process confidential documents using iUseDaily?",
        answer:
          "Browser-based processing can help reduce unnecessary file transfers when working with private documents. However, you should review your organization's data security requirements before processing confidential, financial, legal or business-sensitive information.",
      },
      {
        id: "cookies",
        question: "Does iUseDaily use cookies?",
        answer:
          "iUseDaily may use essential cookies or browser storage to support website functionality and user preferences. Optional analytics and advertising technologies are subject to applicable consent settings. More information is available in our Cookie Policy and Privacy Policy.",
        link: { href: "/cookies", label: "Read the Cookie Policy" },
      },
      {
        id: "cookie-preferences",
        question: "Can I change my cookie preferences?",
        answer:
          "Use Cookie Preferences in the footer or on the Cookie Policy page to manage optional consent. Your browser also lets you clear cookies and site storage.",
        link: {
          href: "/cookies#cookie-preferences",
          label: "Manage cookie preferences",
        },
      },
    ],
  },
  {
    id: "pdf",
    title: "PDF Tools",
    entries: [
      {
        id: "merge-pdf",
        question: "Can I merge multiple PDF files online for free?",
        answer:
          "Yes. The iUseDaily Merge PDF tool allows you to combine multiple PDF documents into a single PDF file. Select your documents, arrange them in the required order, merge them and download the combined file.",
        link: { href: "/tools/pdf/merge", label: "Merge PDFs" },
      },
      {
        id: "compress-pdf",
        question: "How can I compress a PDF file online?",
        answer:
          "Open Compress PDF, select a file, choose an optimization option and download the result. The tool optimizes the PDF structure. It does not downsample embedded images, so compare the result with the original.",
        link: { href: "/tools/pdf/compress", label: "Compress a PDF" },
      },
      {
        id: "split-pdf",
        question: "Can I split a PDF into separate pages?",
        answer:
          "Yes. The Split PDF tool helps you extract selected pages or divide a PDF document according to the available page selection options.",
        link: { href: "/tools/pdf/split", label: "Split a PDF" },
      },
      {
        id: "images-to-pdf",
        question: "How do I convert multiple images into one PDF?",
        answer:
          "Use the Images to PDF tool to select your images, arrange them in the required order and generate a single PDF document. This is useful for combining scanned documents, photographs, assignments and application documents.",
        link: { href: "/tools/pdf/from-image", label: "Convert images to PDF" },
      },
      {
        id: "pdf-to-images",
        question: "Can I convert PDF pages into images?",
        answer:
          "Yes. The PDF to Image tool allows you to convert PDF pages into image files using the supported output formats. This is useful for presentations, document previews and sharing individual pages.",
        link: {
          href: "/tools/pdf/to-image",
          label: "Convert PDF pages to images",
        },
      },
      {
        id: "rotate-pdf",
        question: "Can I rotate PDF pages online?",
        answer:
          "Yes. The Rotate PDF tool allows you to correct the orientation of PDF pages without installing a separate PDF editor.",
        link: { href: "/tools/pdf/rotate", label: "Rotate PDF pages" },
      },
      {
        id: "pdf-to-text",
        question: "Can I extract text from a PDF document?",
        answer:
          "The PDF to Text tool helps extract available text from supported PDF documents. Scanned or image-only PDFs may require optical character recognition (OCR), which is different from standard PDF text extraction.",
        link: { href: "/tools/pdf/to-text", label: "Extract PDF text" },
      },
      {
        id: "pdf-target-size",
        question: "Can I compress a PDF to 100 KB or 200 KB?",
        answer:
          "The result depends on how the original PDF is built and whether it is already optimized. An exact size is not guaranteed. For a scanned document, consider rescanning at smaller dimensions or extracting only the required pages if the recipient accepts them.",
        link: {
          href: "/guides/compress-pdf-for-applications",
          label: "Read the PDF compression guide",
        },
      },
    ],
  },
  {
    id: "images",
    title: "Image Tools",
    entries: [
      {
        id: "compress-image",
        question: "How can I compress an image without installing software?",
        answer:
          "Open the iUseDaily Image Compressor, select your image and adjust the available compression settings. Download the processed image once compression is complete.",
        link: { href: "/tools/image/compress", label: "Compress an image" },
      },
      {
        id: "resize-image",
        question: "Can I resize an image to specific dimensions?",
        answer:
          "Yes. The Image Resizer helps you adjust image width and height to suit website uploads, profile pictures, social media graphics and online application requirements.",
        link: { href: "/tools/image/resize", label: "Resize an image" },
      },
      {
        id: "image-target-size",
        question: "Can I reduce an image size to 20 KB, 50 KB or 100 KB?",
        answer:
          "You can use image compression and resizing options to work towards a required file size. The final result depends on the image dimensions, format, visual complexity and compression settings.",
        link: {
          href: "/guides/compress-image-to-50kb",
          label: "Read the image compression guide",
        },
      },
      {
        id: "convert-image",
        question: "Can I convert JPG to PNG or WebP online?",
        answer:
          "Yes. The Image Converter allows you to convert images between supported formats, including common formats such as JPG, PNG and WebP.",
        link: { href: "/tools/image/convert", label: "Convert an image" },
      },
      {
        id: "crop-image",
        question: "Can I crop images online for free?",
        answer:
          "Yes. The Image Cropper helps you remove unwanted areas of an image and adjust its composition for different digital requirements.",
        link: { href: "/tools/image/crop", label: "Crop an image" },
      },
      {
        id: "remove-background",
        question: "Can I remove an image background online?",
        answer:
          "The Background Remover tool helps separate the main subject of an image from its background. Results depend on image quality, subject complexity and the background removal technology used.",
        link: {
          href: "/tools/image/background-remover",
          label: "Remove an image background",
        },
      },
      {
        id: "product-images",
        question: "Can I edit multiple product images at once?",
        answer:
          "The Bulk Product Image Studio is designed to help online sellers and businesses prepare multiple product images using available batch editing, resizing and export features.",
        link: {
          href: "/tools/image/product-image-studio",
          label: "Open Product Image Studio",
        },
      },
      {
        id: "image-quality",
        question: "Does image compression reduce image quality?",
        answer:
          "Lossy image compression may reduce visual quality to achieve smaller file sizes. The impact depends on the original image, output format and selected quality settings. Always preview the result before using it.",
      },
    ],
  },
  {
    id: "text",
    title: "Text Tools",
    entries: [
      {
        id: "word-count",
        question: "How can I count words and characters online?",
        answer:
          "The iUseDaily Word Counter helps you measure the number of words, characters and sentences in your text. It is useful for assignments, articles, website content and social media captions.",
        link: {
          href: "/tools/text/word-counter",
          label: "Count words and characters",
        },
      },
      {
        id: "case-converter",
        question: "Can I convert text to uppercase or lowercase?",
        answer:
          "Yes. The Case Converter helps you change text capitalization using the available case conversion options without manually rewriting your content.",
        link: { href: "/tools/text/case-converter", label: "Change text case" },
      },
      {
        id: "duplicate-lines",
        question: "How can I remove duplicate lines from text?",
        answer:
          "Use the Remove Duplicates tool to identify and remove repeated lines from text lists. This is useful for cleaning copied content, lists and repetitive data.",
        link: {
          href: "/tools/text/remove-duplicates",
          label: "Remove duplicate lines",
        },
      },
      {
        id: "compare-text",
        question: "Can I compare two text documents online?",
        answer:
          "Paste two versions into Text Compare to highlight revisions at line, word or character level. Extract the text first if you are starting from files such as PDFs.",
        link: { href: "/tools/text/compare", label: "Compare text" },
      },
      {
        id: "lorem-ipsum",
        question: "Can I generate Lorem Ipsum placeholder text?",
        answer:
          "Yes. The Lorem Ipsum Generator creates placeholder text for website designs, application interfaces, presentations and graphic design layouts.",
        link: {
          href: "/tools/text/lorem-ipsum",
          label: "Generate placeholder text",
        },
      },
    ],
  },
  {
    id: "developer",
    title: "Developer Tools",
    entries: [
      {
        id: "developer-tools",
        question: "Does iUseDaily provide free online developer tools?",
        answer:
          "Yes. iUseDaily offers browser-based developer utilities for working with JSON, encoded text, timestamps, regular expressions, code formatting and other common software development tasks.",
        link: {
          href: "/categories/developer",
          label: "Browse developer tools",
        },
      },
      {
        id: "json-format",
        question: "How can I format and validate JSON online?",
        answer:
          "Use the JSON Formatter to format JSON into a readable structure and identify syntax errors. This helps developers inspect API responses, configuration files and structured data.",
        link: {
          href: "/tools/developer/json-formatter",
          label: "Format and validate JSON",
        },
      },
      {
        id: "json-compare",
        question: "Can I compare two JSON files?",
        answer:
          "The JSON Compare tool helps developers identify differences between JSON data structures. It is useful for reviewing API responses, configuration changes and development data.",
        link: { href: "/tools/developer/json-compare", label: "Compare JSON" },
      },
      {
        id: "json-typescript",
        question: "Can I convert JSON into TypeScript types?",
        answer:
          "Yes. The JSON to TypeScript tool helps generate TypeScript type definitions from JSON data. Generated types should be reviewed before being used in production applications.",
        link: {
          href: "/tools/developer/json-to-typescript",
          label: "Generate TypeScript types",
        },
      },
      {
        id: "jwt",
        question: "Can I decode a JWT token online?",
        answer:
          "The JWT Decoder helps inspect the header and payload of a JSON Web Token. Decoding a JWT does not verify its signature or prove that the token is authentic or trustworthy.",
        link: {
          href: "/tools/developer/jwt-decoder",
          label: "Open JWT Decoder",
        },
      },
      {
        id: "base64",
        question: "Can I encode and decode Base64 text?",
        answer:
          "Yes. The Base64 utility helps encode and decode supported data using Base64. Base64 is an encoding format, not encryption, and should not be used to protect sensitive information.",
        link: {
          href: "/tools/developer/base64-converter",
          label: "Encode or decode Base64",
        },
      },
      {
        id: "regex",
        question: "Can I test regular expressions online?",
        answer:
          "The Regex Tester helps developers test regular expression patterns against sample text and inspect matching results.",
        link: {
          href: "/tools/developer/regex-tester",
          label: "Test a regular expression",
        },
      },
      {
        id: "uuid-timestamp",
        question: "Can I generate UUIDs and convert Unix timestamps?",
        answer:
          "Yes. iUseDaily provides developer utilities for generating universally unique identifiers and converting Unix timestamps into readable date and time values.",
        link: {
          href: "/categories/developer",
          label: "Find the UUID and timestamp tools",
        },
      },
    ],
  },
  {
    id: "business",
    title: "Business Tools",
    entries: [
      {
        id: "invoices",
        question: "Can I create invoices and quotations online for free?",
        answer:
          "The Instant Business Document Generator helps freelancers and businesses prepare professional documents such as invoices and quotations using the available document templates and customization options.",
        link: {
          href: "/tools/business/document-generator",
          label: "Create a business document",
        },
      },
      {
        id: "business-documents",
        question:
          "Can I create business documents without accounting software?",
        answer:
          "Yes. The Business Document Generator helps prepare supported business documents directly through your browser. It is a document creation utility rather than a complete accounting or enterprise resource planning system.",
      },
      {
        id: "barcodes",
        question: "Can I generate product barcodes and labels online?",
        answer:
          "The Smart Barcode & Label Studio helps businesses create supported barcode formats and product labels for inventory, packaging and retail workflows.",
        link: {
          href: "/tools/business/barcode-label-studio",
          label: "Generate barcodes and labels",
        },
      },
      {
        id: "small-business",
        question: "Can small businesses use iUseDaily for everyday operations?",
        answer:
          "Yes. Small businesses can use iUseDaily for document preparation, spreadsheet cleaning, product image editing, barcode generation, QR codes and everyday calculations.",
        link: {
          href: "/guides/free-tools-for-small-businesses",
          label: "See small business workflows",
        },
      },
    ],
  },
  {
    id: "data",
    title: "Excel and Data Tools",
    entries: [
      {
        id: "spreadsheet-cleaning",
        question: "Can I clean Excel and CSV files online?",
        answer:
          "The Excel & CSV Data Cleaner helps users prepare spreadsheet data using supported cleaning, formatting and transformation operations.",
        link: {
          href: "/tools/data/excel-csv-cleaner",
          label: "Clean a spreadsheet",
        },
      },
      {
        id: "duplicate-rows",
        question: "Can I remove duplicate rows from Excel or CSV files?",
        answer:
          "Yes. The data cleaning tool helps identify and remove duplicate records according to the available duplicate detection settings.",
        link: {
          href: "/guides/remove-duplicate-rows-excel",
          label: "Read the duplicate records guide",
        },
      },
      {
        id: "spreadsheet-import",
        question:
          "Can I use iUseDaily to prepare spreadsheet data for other applications?",
        answer:
          "The data cleaning tool can help organize and standardize spreadsheet information before importing it into other applications. Always verify that the exported file meets the requirements of the destination software.",
      },
    ],
  },
  {
    id: "calculators",
    title: "Online Calculators",
    entries: [
      {
        id: "calculators",
        question: "What free online calculators are available on iUseDaily?",
        answer:
          "iUseDaily provides calculators for percentages, age, BMI, discounts, GST, loan EMI and date differences.",
        link: { href: "/categories/calculators", label: "Browse calculators" },
      },
      {
        id: "gst",
        question: "Can I calculate GST online?",
        answer:
          "Yes. The GST Calculator helps estimate Goods and Services Tax amounts based on the entered price and selected tax rate. Results should be verified against applicable tax requirements.",
        link: {
          href: "/tools/calculators/gst",
          label: "Open the GST Calculator",
        },
      },
      {
        id: "emi",
        question: "Can I calculate monthly loan EMI?",
        answer:
          "The Loan EMI Calculator helps estimate monthly installment amounts based on the loan principal, interest rate and repayment duration. Actual lender charges and repayment terms may differ.",
        link: {
          href: "/tools/calculators/loan-emi",
          label: "Open the Loan EMI Calculator",
        },
      },
      {
        id: "age",
        question: "Can I calculate my exact age from my date of birth?",
        answer:
          "The Age Calculator helps calculate age based on a selected birth date and reference date, using the available date calculation options.",
        link: {
          href: "/tools/calculators/age",
          label: "Open the Age Calculator",
        },
      },
    ],
  },
  {
    id: "everyday",
    title: "Everyday Utilities",
    entries: [
      {
        id: "qr",
        question: "Can I generate QR codes for free?",
        answer:
          "Yes. The QR Code Generator helps create QR codes using supported content types, such as website links and text. Always test the generated QR code before printing or sharing it.",
        link: {
          href: "/tools/other/qr-generator",
          label: "Generate a QR code",
        },
      },
      {
        id: "password-generator",
        question: "Can I generate strong passwords online?",
        answer:
          "The Password Generator helps create passwords using configurable character and length options. Use a unique password for each account and consider storing it in a trusted password manager.",
        link: {
          href: "/tools/other/password-generator",
          label: "Generate a password",
        },
      },
      {
        id: "password-checker",
        question: "Can I check password strength online?",
        answer:
          "The Password Strength Checker provides an estimate of password strength based on its available evaluation methods. A strong rating does not guarantee that a password has never been exposed or compromised.",
        link: {
          href: "/tools/other/password-checker",
          label: "Check password strength",
        },
      },
    ],
  },
  {
    id: "troubleshooting",
    title: "Device Compatibility and Troubleshooting",
    entries: [
      {
        id: "devices",
        question: "Does iUseDaily work on mobile phones and tablets?",
        answer:
          "iUseDaily is designed with responsive web interfaces for desktops, laptops, smartphones and tablets. Processing performance and feature availability may vary depending on your device and browser.",
      },
      {
        id: "troubleshooting",
        question: "Why is a tool not working on my device?",
        answer:
          "A tool may be affected by unsupported file formats, browser restrictions, insufficient device memory, large files or an outdated browser. Try updating your browser, refreshing the page or using a smaller supported file.",
      },
    ],
  },
  {
    id: "support",
    title: "Support and Updates",
    entries: [
      {
        id: "support",
        question: "How can I suggest a new online tool or report a problem?",
        answer:
          "You can contact the iUseDaily team through our Contact page to suggest new tools, report technical issues or share feedback. Your suggestions help us improve the platform.",
        link: { href: "/contact", label: "Contact iUseDaily" },
      },
      {
        id: "roadmap",
        question: "Will iUseDaily introduce more tools in the future?",
        answer:
          "We add and improve tools over time. Every tool in the directory is available to use now. If you need something that is missing, send us a suggestion through the Contact page.",
        link: { href: "/tools", label: "Browse all available tools" },
      },
    ],
  },
] satisfies {
  id: string;
  title: string;
  entries: (FaqEntry & { id: string })[];
}[];

export type FaqEntry = {
  question: string;
  answer: string;
  link?: { href: string; label: string };
};

const questionsById = new Map(
  faqGroups.flatMap(({ entries }) =>
    entries.map((entry) => [entry.id, entry] as const),
  ),
);

export const homeFaqs = [
  "about",
  "free",
  "account",
  "uploads",
  "storage",
  "devices",
  "troubleshooting",
  "cookie-preferences",
  "support",
].map((id) => questionsById.get(id)!);
