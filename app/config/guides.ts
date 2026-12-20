import { developerGuide, expansionGuides } from "./guides-expansion";

export type GuideSection = {
  title: string;
  body: string[];
  /** Optional list shown after the paragraphs; numbered when `ordered`. */
  list?: string[];
  ordered?: boolean;
  links?: { title: string; href: string }[];
};

export type Guide = {
  slug: string;
  title: string;
  /** Shorter <title> when the headline is long; the H1 always uses `title`. */
  seoTitle?: string;
  category: string;
  description: string;
  published: string;
  updated?: string;
  tools: string[];
  sections: GuideSection[];
  faqs?: [string, string][];
  sources?: { title: string; href: string }[];
};

const firstEdition = "2026-12-05";

export const guides: Guide[] = [
  {
    slug: "free-tools-for-college-students",
    title: "10 Free Online Tools Every College Student Should Know",
    seoTitle: "10 Free Online Tools for College Students",
    category: "Work and study",
    description: "Build a simple workflow for submitting assignments, preparing applications and coordinating group projects.",
    published: firstEdition,
    tools: ["/tools/pdf/merge", "/tools/pdf/rotate", "/tools/pdf/split", "/tools/pdf/compress", "/tools/image/crop", "/tools/image/resize", "/tools/text/word-counter", "/tools/text/remove-duplicates", "/tools/other/time-converter", "/tools/calculators/percentage"],
    sections: [
      { title: "Assemble the assignment", body: ["Use Merge PDF to put your cover sheet, main report and appendices in the required order. Rotate PDF can fix a sideways scan, and Split PDF can extract selected pages when a tutor asks for an appendix on its own. Open the merged file and count the pages before you rename it for submission.", "Use Compress PDF only if your file is near the upload limit. Compare the two files and keep the original. A scan that already contains compressed images may need a fresh scan at a lower resolution instead."] },
      { title: "Prepare a photo and check the text", body: ["For an application photo, use Crop Image to match the requested aspect ratio, then Resize Image to set the exact pixel dimensions. Keep a separate copy of your original photograph. For a report, paste only the text that counts toward your word limit into Word Counter. Your institution may exclude references and captions.", "Remove Duplicates can clean a list of sources copied into a shared note. Review the list first because two versions of the same title may refer to different editions."] },
      { title: "Coordinate deadlines and grades", body: ["Use Time Converter with the actual meeting date when teammates are in different time zones. Copy the date as well as the time because the meeting can fall on different calendar days. For a score of 42 out of 50, use Percentage Calculator to get 84%. Apply your course’s weighting separately if the assignment is only part of the final grade."] },
    ],
  },
  {
    slug: "merge-pdf-files-online",
    title: "How to Merge Multiple PDF Files Without Installing Software",
    seoTitle: "How to Merge PDF Files Without Software",
    category: "PDF workflows",
    description: "Combine documents in the right order, check the result and handle protected or interactive PDFs.",
    published: firstEdition,
    tools: ["/tools/pdf/merge", "/tools/pdf/rotate", "/tools/pdf/split"],
    sections: [
      { title: "Prepare the source files", body: ["Export each document to PDF first. For an assignment with a cover sheet, a nine-page report and a two-page appendix, you should expect a 12-page result. Use Rotate PDF on a misoriented scan before assembling the set. If you only need a few pages from the appendix, extract those pages first."] },
      { title: "Merge in the intended order", body: ["Open Merge PDF, select at least two PDF files and reorder the entries with the move controls. The uploaded file list controls the output order. Leave the bookmark option enabled if you want a bookmark to the first page of each input file. Give the output a descriptive file name, merge and download it."] },
      { title: "Verify the download before sending it", body: ["Open the downloaded PDF and spot-check the boundaries between documents. In the example, the report should start on page 2 and the appendix on page 11. Keep the originals and explicitly test any forms or links you need in the combined file. Copying pages does not guarantee that interactive features carry over.", "If the browser rejects a protected or damaged file, get a readable, authorized source copy and try again. On mobile, split a large job into smaller groups when your browser is short on memory. Check the final sequence again after combining the groups."] },
    ],
  },
  {
    slug: "compress-pdf-for-applications",
    title: "How to Compress PDF Files for Online Applications",
    seoTitle: "Compress PDF Files for Online Applications",
    category: "PDF workflows",
    description: "Work within an upload limit while keeping scanned signatures, text and small details readable.",
    published: firstEdition,
    updated: "2026-12-14",
    tools: ["/tools/pdf/compress", "/tools/pdf/split", "/tools/image/resize", "/tools/image/compress", "/tools/pdf/from-image"],
    sections: [
      { title: "Start with the portal’s actual limits", body: ["Check the application instructions for the file type and maximum size per upload. Your portal may require separate files for different documents, so check whether a combined PDF is allowed. Keep your originals and compare sizes in your file manager, especially when you are close to the portal’s limit."] },
      { title: "Try structural optimization first", body: ["Open Compress PDF, load the document and start with the least invasive option. Download the result and compare its file size to the original. The optimizer rewrites PDF structures and can save space in some documents. It does not recompress embedded images, so a photo-heavy or already optimized PDF may change very little.", "If the portal has a hypothetical 2 MB limit and your result is still 2.4 MB, review whether only selected pages are required. Split out the relevant pages when the portal allows it. For a document you created from photographs, go back to the original images, resize those appropriately and rebuild the PDF."] },
      { title: "Check readability and page order", body: ["Reopen the result and zoom in on dates, seals and small text. Check the page count and order, and confirm that any interactive field or signature you need still works. Compare the same small text and signatures in the original and export at the same zoom before choosing the smaller file. When a document must retain a digital signature, confirm the receiving organization’s requirements before rewriting it."] },
      { title: "Compare a text PDF and an image-only scan", body: ["In Compress PDF, load the sample text PDF and run Basic Optimization. Record the original and result sizes. Repeat with the sample scan PDF, which uses raster images of the same pages. Check that the page count and order stay the same and that DEMO-042 and the small print remain legible. If a file is larger after optimization, keep the original or work from the source images."], links: [
        { title: "Open Compress PDF and load the sample files", href: "/tools/pdf/compress" },
        { title: "Reduce oversized source images", href: "/tools/image/compress" },
        { title: "Assemble the adjusted pages into one PDF", href: "/guides/convert-multiple-images-to-pdf" },
      ] },
    ],
  },
  developerGuide,
  {
    slug: "resize-images-for-applications",
    title: "How to Resize Images for Online Application Forms",
    seoTitle: "Resize Images for Online Application Forms",
    category: "Image editing",
    description: "Meet the exact size, aspect ratio and format requested by an application portal without distorting your image.",
    published: firstEdition,
    updated: "2026-12-08",
    tools: ["/tools/image/crop", "/tools/image/resize", "/tools/image/compress", "/tools/image/convert"],
    sections: [
      { title: "Write down the four requirements", body: ["Read the instructions for your specific application and record width, height, file type and maximum size. Pixel dimensions and file size describe different things. A 600 × 800 image can still exceed a size limit depending on the format and the photograph.", "For a hypothetical example, suppose a form asks for 300 × 400 pixels. That is a 3:4 portrait aspect ratio. If the original camera image has a different ratio, resize after cropping so the face or document does not stretch. The numbers here are an example, not requirements for any agency."] },
      { title: "Crop, resize and save a copy", body: ["Open Crop Image, frame the relevant area and download the crop. Open Resize Image, use aspect-ratio lock when the crop matches the target ratio and enter the target dimensions. Check the width and height before saving. Choose the format requested by the portal."] },
      { title: "Check size and visual quality", body: ["If a job application JPEG is still too large, set the limit in Image Compressor and check the reported result. Compare the output at 100% zoom before applying more compression. Tiny text or signatures can become fuzzy at aggressive settings. Reopen the final image, verify its actual format and dimensions and confirm the portal accepts it. Keep the higher-quality original for future applications."] },
      { title: "Check Kerala PSC instructions for the specific application", body: ["If you are preparing a Kerala PSC profile photo, open the Commission’s photo instructions and the notice for the post. Check the current width, height, file type, file size and any rules about the text printed on the photo. Apply those requirements to the crop and export. The example above is a practice size, so confirm the actual file in the registration preview."] },
    ],
    sources: [{ title: "Kerala Public Service Commission photo instructions", href: "https://www.keralapsc.gov.in/instruction-regarding-photo" }],
  },
  {
    slug: "jpg-png-webp",
    title: "JPG vs PNG vs WebP: Choosing the Right Image Format",
    seoTitle: "JPG vs PNG vs WebP: Which Format to Use",
    category: "Image editing",
    description: "Choose an export format based on photo quality, transparency, small text and destination compatibility.",
    published: firstEdition,
    tools: ["/tools/image/convert", "/tools/image/compress", "/tools/image/resize"],
    sections: [
      { title: "Choose based on what the image contains", body: ["JPEG is a practical choice for many photos, especially when an upload form requires it. Its lossy encoding can soften sharp lines or add visible artifacts at low quality, and it cannot store transparency. PNG uses lossless encoding and supports transparency, which makes it useful for logos and interface screenshots. A PNG photograph can be substantially larger than a visually similar JPEG.", "WebP supports both lossy and lossless encoding and can support transparency. A browser conversion tool’s exact options depend on the encoded output that the browser supports. Check the file type shown for the export instead of relying solely on the filename."] },
      { title: "Compare the outputs that matter", body: ["Choose a representative photo and a screenshot. Export alternatives with Image Converter, then compare file sizes and inspect the parts that are easiest to damage: letters, edges, gradients and transparent backgrounds. If a deadline portal asks for PNG or JPEG only, prioritize the required format.", "When an image is much larger in pixels than the destination displays, resize it first. Keep your master file, especially before converting a transparent logo to JPEG or repeatedly saving a photo in a lossy format. An animated GIF converted through the still-image tool loses its animation."] },
    ],
    sources: [{ title: "MDN image file type and format guide", href: "https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types" }],
  },
  {
    slug: "calculate-gst-in-india",
    title: "How to Calculate GST in India with Practical Examples",
    seoTitle: "How to Calculate GST in India: Examples",
    category: "Calculations",
    description: "Work out tax-exclusive and tax-inclusive prices, understand the component breakdown and check the applicable rate.",
    published: firstEdition,
    tools: ["/tools/calculators/gst", "/tools/calculators/percentage"],
    sections: [
      { title: "Check the rate and place of supply", body: ["GST Calculator applies the rate you select. It does not classify a product, determine place of supply or decide if an exemption applies. Where a supply is intra-state, CGST and SGST or UTGST generally apply. Inter-state supplies generally use IGST. Use official guidance for exceptions and the current rate for your item or service."] },
      { title: "Add GST to a tax-exclusive price", body: ["For arithmetic practice, assume a base of ₹1,000 and a total rate of 18%. Tax equals ₹1,000 × 0.18 = ₹180, and the inclusive total is ₹1,180. At an equal intra-state split, CGST and SGST are ₹90 each. With IGST, the full ₹180 appears as one component. These examples illustrate the calculation; 18% is not a recommendation for a particular supply."] },
      { title: "Back out GST from an inclusive total", body: ["For a total of ₹1,180 at 18%, divide by 1.18 to get a pre-tax price of ₹1,000. Subtract the base from the total to get ₹180. Multiplying ₹1,180 by 18% would apply tax to a figure that already contains tax. Select Remove GST and enter the inclusive amount. Use appropriate invoice-level rounding and confirm current requirements before filing or billing."] },
    ],
    sources: [{ title: "CBIC sectoral GST FAQs", href: "https://cbic-gst.gov.in/sectoral-faq.html" }, { title: "CBIC GST rate FAQs", href: "https://cbic-gst.gov.in/gst-rates-faq.html" }],
  },
  {
    slug: "create-qr-code-for-business",
    title: "How to Create a QR Code for Your Business",
    category: "Work and study",
    description: "Create, test and print a QR code that customers can scan to reach the right destination.",
    published: firstEdition,
    tools: ["/tools/other/qr-generator", "/tools/image/resize"],
    sections: [
      { title: "Pick the destination before designing the code", body: ["Use a stable HTTPS link you control, such as your menu or appointment page. Copy the exact URL from a browser and open it on a phone to check how it looks. A printed static code continues to contain its original URL. You can update content at that URL, but a new URL requires a new code or a redirect you control."] },
      { title: "Generate a test copy", body: ["Select the URL content type in QR Code Generator, paste the destination and generate a preview. Start with a dark code on a light background. Preserve the blank margin so a scanner can identify the edges. For simple designs, avoid placing large logos or visual elements over the code. Download PNG for a quick proof or SVG for a design workflow that accepts it."] },
      { title: "Test at the actual size", body: ["Print one proof at the size and contrast you plan to use. Scan it with more than one phone and from a realistic distance. Check that the destination opens without an unwanted sign-in or error. Add a short text URL for people who cannot scan the code. A Wi‑Fi or contact code exposes its embedded information to anyone who scans it, so share only details you intend to make public."] },
    ],
  },
  {
    slug: "browser-based-pdf-tool-privacy",
    title: "Understanding Privacy in Browser-Based PDF Tools",
    category: "PDF workflows",
    description: "Learn the difference between selecting a local file, making an upload and sharing a generated document.",
    published: firstEdition,
    tools: ["/tools/pdf/merge", "/tools/pdf/to-text", "/tools/pdf/protect"],
    sections: [
      { title: "The file picker grants local access", body: ["The browser can read a selected file in a page even when the site does not upload it. iUseDaily’s merge processor creates a PDF in browser memory, and PDF to Text reads the existing text layer locally. The site still has to load its pages and assets. Read the Privacy Policy for the separate hosting, search and verification requests."] },
      { title: "What a local download does and does not do", body: ["A generated PDF goes to your browser’s download location. Your operating system, extensions and sync settings can still affect who can access that copy. If you use a shared computer, keep track of any downloads and clipboard content that you choose to create.", "A scanned page may contain no text layer for PDF to Text to read. In that case, plain-text extraction can return little or no output. Use an approved OCR workflow if your organization permits it, and verify the output for sensitive text before sharing it."] },
      { title: "Use an appropriate workflow for sensitive material", body: ["Follow your organization’s rules when handling student records, customer documents or contracts. Test a new workflow with a harmless sample first. If you protect a PDF, open the output in the target reader to verify that it asks for the expected password. Share that password over a separate approved channel and keep the original in the intended storage location."] },
    ],
  },
  {
    slug: "calculate-loan-emi",
    title: "How to Calculate Loan EMI with Practical Examples",
    seoTitle: "How to Calculate Loan EMI: Worked Examples",
    category: "Calculations",
    description: "Estimate monthly payments, compare terms and understand why a lender’s repayment schedule may differ.",
    published: firstEdition,
    tools: ["/tools/calculators/loan-emi", "/tools/calculators/percentage"],
    sections: [
      { title: "Gather the three inputs", body: ["Use the principal borrowed, the annual interest rate and the duration. Check whether the quoted rate is fixed or variable and whether fees are added to the amount financed. The calculator estimates a fixed-rate amortizing loan. Convert years to months and divide the annual percentage rate by 1,200 to get the monthly rate as a decimal."] },
      { title: "Work through a monthly payment", body: ["For principal P, monthly rate r and n payments, the formula is P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1). Use P ÷ n when r is zero. With ₹120,000 at an illustrative 12% annual rate over 12 months, r is 0.01, the payment is about ₹10,661.85 a month and total interest is about ₹7,942.26 before fees. The tool’s headline may display a rounded whole-currency amount."] },
      { title: "Compare the term and the total cost", body: ["Run a second calculation holding the principal and rate constant but choosing a longer term. Compare the monthly amount with total interest and total repayment. A lower payment can mean more interest over the life of the loan. Confirm the lender’s quote, fees, rounding rules, rate changes and repayment schedule before making a decision."] },
    ],
  },
  {
    slug: "productivity-tools-for-teachers",
    title: "Free Productivity Tools for Teachers and Educational Institutions",
    seoTitle: "Free Productivity Tools for Teachers",
    category: "Work and study",
    description: "Build handouts, review assignment instructions and share classroom resources with everyday browser tools.",
    published: firstEdition,
    tools: ["/tools/pdf/merge", "/tools/pdf/split", "/tools/text/compare", "/tools/text/word-counter", "/tools/other/qr-generator"],
    sections: [
      { title: "Assemble a packet with a predictable order", body: ["Merge the lesson outline, activity pages and reference sheet. Keep an answer key as a separate file before sharing the student packet. If an existing PDF includes answers on its final two pages, use Split PDF to extract only the pages intended for students. Read through the downloaded copy before posting it."] },
      { title: "Review instructions with a small checklist", body: ["Compare the current assignment instructions with last term’s using Text Compare. Check dates, submission method and grading criteria by hand after reviewing the differences. Use Word Counter on sample responses to see if a suggested length is realistic. Tell students which elements count toward the limit."] },
      { title: "Share a link without hiding the destination", body: ["Create a QR code for a public course resource or approved learning-platform link. Include a readable URL alongside the image and test both from a student view. Avoid putting private student information in QR codes. When processing class materials, check accessibility of the exported documents and follow your institution’s handling rules for personal records."] },
    ],
  },
  {
    slug: "generate-strong-passwords",
    title: "How to Generate Strong Passwords and Improve Online Security",
    seoTitle: "How to Generate Strong Passwords",
    category: "Everyday security",
    description: "Generate a unique password, save it in a manager and understand the limits of strength estimates.",
    published: firstEdition,
    tools: ["/tools/other/password-generator", "/tools/other/password-checker"],
    sections: [
      { title: "Generate a unique password for each account", body: ["Check what length and characters the account accepts, then select a long length and compatible character options in Password Generator. The tool uses the browser’s Web Crypto random number generator. Save the new password in your password manager and avoid reusing it for another service. A manager’s built-in generator can reduce the need to copy passwords."] },
      { title: "Treat the strength checker as an estimate", body: ["Compare invented examples to see why dates, dictionary words and predictable sequences can be weak. A strength score depends on heuristics and assumptions about the attacker. It cannot tell whether a specific password was exposed or how fast a real attacker will guess it. Leave existing account passwords out of demonstration tools."] },
      { title: "Protect the account beyond its password", body: ["Enable multi-factor authentication when offered and prefer phishing-resistant methods such as passkeys where available. Keep recovery codes in a protected location. If a password is shared or compromised, replace it on that account and anywhere else it was reused. Check the destination sign-in page before entering an account password."] },
    ],
    sources: [{ title: "NIST Digital Identity Guidelines for password authenticators", href: "https://pages.nist.gov/800-63-4/sp800-63b.html#passwordver" }],
  },
  ...expansionGuides,
];

export function guidePath(slug: string) {
  return `/guides/${slug}`;
}

export function readingTime(guide: Guide) {
  const words = [
    guide.description,
    ...guide.sections.flatMap(({ title, body, list = [] }) => [title, ...body, ...list]),
    ...(guide.faqs ?? []).flat(),
  ].join(" ").split(/\s+/).length;
  return Math.ceil(words / 220);
}
