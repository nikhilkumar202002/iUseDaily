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
    updated: "2026-12-27",
    tools: ["/tools/pdf/merge", "/tools/pdf/rotate", "/tools/pdf/split", "/tools/pdf/compress", "/tools/image/crop", "/tools/image/resize", "/tools/text/word-counter", "/tools/text/remove-duplicates", "/tools/other/time-converter", "/tools/calculators/percentage"],
    sections: [
      { title: "Assemble the assignment", body: ["Use Merge PDF to put your cover sheet, main report and appendices in the required order. Rotate PDF can fix a sideways scan, and Split PDF can extract selected pages when a tutor asks for an appendix on its own. Open the merged file and count the pages before you rename it for submission.", "Use Compress PDF only if your file is near the upload limit. Compare the two files and keep the original. A scan that already contains compressed images may need a fresh scan at a lower resolution instead."] },
      { title: "Prepare a photo and check the text", body: ["For an application photo, use Crop Image to match the requested aspect ratio, then Resize Image to set the exact pixel dimensions. Keep a separate copy of your original photograph. For a report, paste only the text that counts toward your word limit into Word Counter. Your institution may exclude references and captions.", "Remove Duplicates can clean a list of sources copied into a shared note. Review the list first because two versions of the same title may refer to different editions."] },
      { title: "Coordinate deadlines and grades", body: ["Use Time Converter with the actual meeting date when teammates are in different time zones. Copy the date as well as the time because the meeting can fall on different calendar days. For a score of 42 out of 50, use Percentage Calculator to get 84%. Apply your course’s weighting separately if the assignment is only part of the final grade."] },
      {
        title: "A worked submission, start to finish",
        body: [
          "Suppose a lab report is due as one PDF under 5 MB. You have a one-page cover sheet, a nine-page report and three phone photos of handwritten calculations. This order avoids doing any step twice:",
        ],
        ordered: true,
        list: [
          "Crop and rotate the photos first, so every calculation reads upright.",
          "Turn the photos into a three-page PDF with Image to PDF.",
          "Export the cover sheet and report from your editor as PDF. Exporting keeps the text selectable, while printing and scanning does not.",
          "Merge the three files. You should have 13 pages, with the calculations starting on page 11.",
          "Check the size. If it is over 5 MB, make the photos smaller and rebuild that part. The photos are almost always what takes the space, not the typed pages.",
        ],
      },
      {
        title: "Work out where your grade stands",
        body: [
          "A percentage for one assignment says little until you apply its weight. Take a course with coursework worth 30%, a midterm worth 20% and a final worth 50%. Scores of 84%, 90% and 71% contribute 25.2, 18 and 35.5 points, for a total of 78.7%.",
          "You can run the same sum backwards. With 43.2 points already earned and a target of 75, you need 31.8 of the remaining 50 points, which means 63.6% on the final.",
        ],
      },
      {
        title: "Mistakes that cost marks",
        body: [],
        list: [
          "Submitting the wrong version. Put a date or version number in the filename and open the exact file you are about to upload.",
          "Trusting one word count. Editors treat hyphenated words, footnotes and captions differently, so follow the count in the submission system.",
          "Giving a meeting time without a zone. 7:30 p.m. in India is 9:00 a.m. in New York in January but 10:00 a.m. in July, because New York changes its clocks and India does not.",
        ],
      },
    ],
    faqs: [
      ["Do I need an account to use these tools?", "No. The tools open without an account, and files are processed in your browser."],
      ["Can I use them on a shared library computer?", "Yes, but delete your downloads and clear copied text before you leave. The files you download stay on that computer."],
    ],
  },
  {
    slug: "merge-pdf-files-online",
    title: "How to Merge Multiple PDF Files Without Installing Software",
    seoTitle: "How to Merge PDF Files Without Software",
    category: "PDF workflows",
    description: "Combine documents in the right order, check the result and handle protected or interactive PDFs.",
    published: firstEdition,
    updated: "2026-12-27",
    tools: ["/tools/pdf/merge", "/tools/pdf/rotate", "/tools/pdf/split"],
    sections: [
      { title: "Prepare the source files", body: ["Export each document to PDF first. For an assignment with a cover sheet, a nine-page report and a two-page appendix, you should expect a 12-page result. Use Rotate PDF on a misoriented scan before assembling the set. If you only need a few pages from the appendix, extract those pages first."] },
      { title: "Merge in the intended order", body: ["Open Merge PDF, select at least two PDF files and reorder the entries with the move controls. The uploaded file list controls the output order. Leave the bookmark option enabled if you want a bookmark to the first page of each input file. Give the output a descriptive file name, merge and download it."] },
      { title: "Verify the download before sending it", body: ["Open the downloaded PDF and spot-check the boundaries between documents. In the example, the report should start on page 2 and the appendix on page 11. Keep the originals and explicitly test any forms or links you need in the combined file. Copying pages does not guarantee that interactive features carry over.", "If the browser rejects a protected or damaged file, get a readable, authorized source copy and try again. On mobile, split a large job into smaller groups when your browser is short on memory. Check the final sequence again after combining the groups."] },
      {
        title: "Work out the page map first",
        body: [
          "Write down where each document should begin before you merge. Start at page 1 and add each file’s page count to find where the next one starts. For a 1-page cover, 9-page report and 2-page appendix, the starting pages are 1, 2 and 11, and the last page is 12.",
          "This takes a minute and catches the two most common errors: a file added twice and a file left out. If the total is wrong, the first section that starts on an unexpected page shows you where the problem is.",
        ],
      },
      {
        title: "Fix common merge problems",
        body: [],
        list: [
          "A file is rejected. It is probably password-protected or damaged. Open it in a PDF reader, and if it asks for a password, get an unlocked copy you are allowed to use.",
          "Some pages are sideways. Rotate those pages in the source file, then merge again.",
          "The pages are different sizes. Merging keeps each page’s original size, so an A4 report and a Letter appendix stay different. Export both at the same size if you plan to print.",
          "The result is too large. Merging does not shrink anything. Look for the one source file that holds most of the size, usually a scan.",
          "Your phone runs out of memory. Merge in two smaller groups, then merge the two results.",
        ],
      },
      {
        title: "When merging is the wrong choice",
        body: [
          "Keep files separate when a portal asks for each document on its own, when only some recipients should see part of the set, or when a document carries a digital signature. Copying a signed document’s pages into a new file does not carry over a valid signature, so send the signed original as it is.",
        ],
      },
    ],
    faqs: [
      ["How many files can I merge at once?", "Up to 20 PDF files in one batch, with each file up to 50 MB."],
      ["Can I merge only some pages of a file?", "Extract those pages with Split PDF first, then add the extract to the merge list."],
      ["Does merging reduce quality?", "Pages are copied rather than turned into images, so text stays sharp. Check forms and links in the result, because interactive features may not carry over."],
    ],
  },
  {
    slug: "compress-pdf-for-applications",
    title: "How to Compress PDF Files for Online Applications",
    seoTitle: "Compress PDF Files for Online Applications",
    category: "PDF workflows",
    description: "Work within an upload limit while keeping scanned signatures, text and small details readable.",
    published: firstEdition,
    updated: "2026-12-27",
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
      {
        title: "Why the same two pages can be 6 KB or 162 KB",
        body: [
          "Our two sample PDFs show how much the source matters. Both contain the same two pages. The text version is about 6 KB, because it stores letters and fonts. The scan version is about 162 KB, roughly 27 times larger, because it stores a picture of each page.",
          "That gap is bigger than any optimizer is likely to close. If you still have the original document, export it to PDF again instead of scanning a printout. If a scan is your only copy, scanning in grayscale at a moderate resolution usually helps more than processing the finished PDF.",
        ],
      },
      {
        title: "Decide what to do next",
        body: [],
        list: [
          "Slightly over the limit: try structural optimization, then remove any pages that were not requested.",
          "Far over the limit, with scans or photos: go back to the images, reduce their dimensions, compress them and rebuild the PDF.",
          "Far over the limit, but mostly typed text: look for one large logo or photo, reduce it in the source document and export again.",
          "Still over the limit: ask whether the portal accepts separate files before you make the document hard to read.",
        ],
      },
    ],
    faqs: [
      ["Will compression make my text blurry?", "The Compress PDF tool does not resample embedded images or convert text to pictures. Blurring usually comes from shrinking the source images too far."],
      ["Why did my file get larger?", "The PDF was probably already optimized. Keep the original in that case."],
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
    updated: "2026-12-27",
    tools: ["/tools/image/crop", "/tools/image/resize", "/tools/image/compress", "/tools/image/convert"],
    sections: [
      { title: "Write down the four requirements", body: ["Read the instructions for your specific application and record width, height, file type and maximum size. Pixel dimensions and file size describe different things. A 600 × 800 image can still exceed a size limit depending on the format and the photograph.", "For a hypothetical example, suppose a form asks for 300 × 400 pixels. That is a 3:4 portrait aspect ratio. If the original camera image has a different ratio, resize after cropping so the face or document does not stretch. The numbers here are an example, not requirements for any agency."] },
      { title: "Crop, resize and save a copy", body: ["Open Crop Image, frame the relevant area and download the crop. Open Resize Image, use aspect-ratio lock when the crop matches the target ratio and enter the target dimensions. Check the width and height before saving. Choose the format requested by the portal."] },
      { title: "Check size and visual quality", body: ["If a job application JPEG is still too large, set the limit in Image Compressor and check the reported result. Compare the output at 100% zoom before applying more compression. Tiny text or signatures can become fuzzy at aggressive settings. Reopen the final image, verify its actual format and dimensions and confirm the portal accepts it. Keep the higher-quality original for future applications."] },
      { title: "Check Kerala PSC instructions for the specific application", body: ["If you are preparing a Kerala PSC profile photo, open the Commission’s photo instructions and the notice for the post. Check the current width, height, file type, file size and any rules about the text printed on the photo. Apply those requirements to the crop and export. The example above is a practice size, so confirm the actual file in the registration preview."] },
      {
        title: "Convert millimetres to pixels",
        body: [
          "Some forms give a print size, such as 35 × 45 mm, instead of pixels. Divide the millimetres by 25.4 to get inches, then multiply by the resolution. At 300 dots per inch, 35 mm becomes 413 pixels and 45 mm becomes 531 pixels.",
          "If the form gives a size in millimetres but no resolution, look for a pixel size elsewhere in the instructions before choosing one yourself.",
        ],
      },
      {
        title: "Work out the crop before you resize",
        body: [
          "A 3000 × 4000 phone photo has a 3:4 shape. It fits a 300 × 400 request exactly, so no crop is needed. A 35 × 45 mm photo is slightly wider for its height. Keeping the full 3000-pixel width, you need a height of 3000 × 45 ÷ 35, or about 3857 pixels, so 143 pixels must be trimmed.",
          "Skipping that crop and forcing the new dimensions would squash the face slightly. The change is small enough to miss in a thumbnail, so compare the result with the original at full size.",
        ],
      },
      {
        title: "Why portals reject photos",
        body: [],
        list: [
          "The extension does not match the content. Renaming photo.png to photo.jpg does not convert it. Use Image Converter.",
          "The file is too small. Some forms set a minimum size as well as a maximum.",
          "The photo was enlarged. Upscaling a small picture adds pixels but no detail.",
          "The photo is sideways. Rotate it and save a new copy, so the upload does not depend on the camera’s orientation tag.",
        ],
      },
    ],
    faqs: [
      ["Should I crop or resize first?", "Crop first to get the right shape, then resize to the exact pixel dimensions."],
      ["Does a higher DPI value improve an online photo?", "No. On a screen, only the pixel dimensions matter. DPI affects the size when the image is printed."],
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
    updated: "2026-12-27",
    tools: ["/tools/image/convert", "/tools/image/compress", "/tools/image/resize"],
    sections: [
      { title: "Choose based on what the image contains", body: ["JPEG is a practical choice for many photos, especially when an upload form requires it. Its lossy encoding can soften sharp lines or add visible artifacts at low quality, and it cannot store transparency. PNG uses lossless encoding and supports transparency, which makes it useful for logos and interface screenshots. A PNG photograph can be substantially larger than a visually similar JPEG.", "WebP supports both lossy and lossless encoding and can support transparency. A browser conversion tool’s exact options depend on the encoded output that the browser supports. Check the file type shown for the export instead of relying solely on the filename."] },
      { title: "Compare the outputs that matter", body: ["Choose a representative photo and a screenshot. Export alternatives with Image Converter, then compare file sizes and inspect the parts that are easiest to damage: letters, edges, gradients and transparent backgrounds. If a deadline portal asks for PNG or JPEG only, prioritize the required format.", "When an image is much larger in pixels than the destination displays, resize it first. Keep your master file, especially before converting a transparent logo to JPEG or repeatedly saving a photo in a lossy format. An animated GIF converted through the still-image tool loses its animation."] },
      {
        title: "What we measured with two sample images",
        body: [
          "We re-saved the two sample images from our Image to PDF tool with the Pillow imaging library and compared the file sizes. The first is a 1109 × 1478 application cover that started as a JPG. The second is a 730 × 973 supporting page that started as a PNG.",
        ],
        list: [
          "Cover: JPG at quality 85 was 147 KB, PNG was 337 KB and WebP at quality 85 was 58 KB.",
          "Supporting page: JPG at quality 85 was 77 KB, PNG was 34 KB, WebP at quality 85 was 28 KB and lossless WebP was 11 KB.",
        ],
      },
      {
        title: "What the numbers show",
        body: [
          "The winner changed with the content. PNG was more than twice the size of JPG for the cover, but less than half the size of JPG for the page. Flat colour and repeated shapes suit lossless formats. Fine variation suits lossy ones.",
          "The original cover JPG was about 129 KB, so saving it again at quality 85 made it larger and could not restore any detail. Avoid re-saving a JPG unless you are also changing its dimensions or lowering the quality on purpose. These are results for two images, so test your own before you set a rule for a whole site.",
        ],
      },
      {
        title: "A quick way to decide",
        body: [],
        list: [
          "Photo for a form: JPG, unless the form names another format.",
          "Logo or anything with transparency: PNG, or WebP when it is only used on the web.",
          "Screenshot with small text: PNG or lossless WebP.",
          "Photo on your own website: WebP, after checking it at full size.",
          "Master copy for later editing: keep the original file and export copies from it.",
        ],
      },
    ],
    faqs: [
      ["Is WebP always smaller than JPG?", "No. It often is, but the result depends on the image and the quality settings. Compare actual files."],
      ["Can converting a JPG to PNG improve it?", "No. PNG keeps the pixels it is given, including any JPG artifacts, and the file is often larger."],
      ["Do quality settings mean the same thing in every format?", "No. Quality 85 in JPG and quality 85 in WebP are different scales. Judge by looking at the result."],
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
    updated: "2026-12-27",
    tools: ["/tools/calculators/gst", "/tools/calculators/percentage"],
    sections: [
      { title: "Check the rate and place of supply", body: ["GST Calculator applies the rate you select. It does not classify a product, determine place of supply or decide if an exemption applies. Where a supply is intra-state, CGST and SGST or UTGST generally apply. Inter-state supplies generally use IGST. Use official guidance for exceptions and the current rate for your item or service."] },
      { title: "Add GST to a tax-exclusive price", body: ["For arithmetic practice, assume a base of ₹1,000 and a total rate of 18%. Tax equals ₹1,000 × 0.18 = ₹180, and the inclusive total is ₹1,180. At an equal intra-state split, CGST and SGST are ₹90 each. With IGST, the full ₹180 appears as one component. These examples illustrate the calculation; 18% is not a recommendation for a particular supply."] },
      { title: "Back out GST from an inclusive total", body: ["For a total of ₹1,180 at 18%, divide by 1.18 to get a pre-tax price of ₹1,000. Subtract the base from the total to get ₹180. Multiplying ₹1,180 by 18% would apply tax to a figure that already contains tax. Select Remove GST and enter the inclusive amount. Use appropriate invoice-level rounding and confirm current requirements before filing or billing."] },
      {
        title: "Know which rates are current",
        body: [
          "Since 22 September 2025, most supplies fall under main rates of 5% or 18%, with 40% for specified luxury and demerit goods and a nil rate for some essentials. The earlier 12% and 28% slabs were largely removed. Older articles, price lists and invoice templates may still show them.",
          "Some goods have special rates, and a classification can change. Look up your own item or service in current official guidance. When you check an older invoice, use the rate that applied on that date by entering it as a custom rate.",
        ],
      },
      {
        title: "An invoice with two rates",
        body: [
          "Assume two lines sold within one state: goods worth ₹2,400 taxed at 5% and a service worth ₹3,500 taxed at 18%. The tax is ₹120 on the first line and ₹630 on the second. The taxable value is ₹5,900, the total tax is ₹750 and the invoice comes to ₹6,650.",
          "Because this is an intra-state sale, the ₹750 splits into ₹375 CGST and ₹375 SGST. Do not average the two rates. Applying 11.5% to ₹5,900 gives ₹678.50, which is wrong because the lines have different values.",
        ],
      },
      {
        title: "Discounts and rounding",
        body: [
          "When a discount is agreed before the sale and shown on the invoice, it generally reduces the taxable value. A ₹3,500 service with 10% off is taxed on ₹3,150. At 18%, the tax is ₹567 and the total is ₹3,717.",
          "Inclusive prices rarely divide evenly. A ₹999 price that includes 18% contains a base of ₹846.61 and tax of ₹152.39. Rounding each line can differ by a few paise from rounding the invoice total, so choose one method and use it consistently.",
        ],
      },
    ],
    faqs: [
      ["Is 18% of the inclusive price the GST amount?", "No. Divide the inclusive price by 1.18 to find the base, then subtract. Taking 18% of the inclusive total overstates the tax."],
      ["What is the difference between CGST, SGST and IGST?", "CGST and SGST (or UTGST) are generally charged together on supplies within a state. IGST is generally charged on supplies between states."],
      ["Can this guide tell me which rate to charge?", "No. It explains the arithmetic. Check the classification with official guidance or a tax professional."],
    ],
    sources: [{ title: "CBIC sectoral GST FAQs", href: "https://cbic-gst.gov.in/sectoral-faq.html" }, { title: "CBIC GST rate FAQs", href: "https://cbic-gst.gov.in/gst-rates-faq.html" }],
  },
  {
    slug: "create-qr-code-for-business",
    title: "How to Create a QR Code for Your Business",
    category: "Work and study",
    description: "Create, test and print a QR code that customers can scan to reach the right destination.",
    published: firstEdition,
    updated: "2026-12-27",
    tools: ["/tools/other/qr-generator", "/tools/image/resize"],
    sections: [
      { title: "Pick the destination before designing the code", body: ["Use a stable HTTPS link you control, such as your menu or appointment page. Copy the exact URL from a browser and open it on a phone to check how it looks. A printed static code continues to contain its original URL. You can update content at that URL, but a new URL requires a new code or a redirect you control."] },
      { title: "Generate a test copy", body: ["Select the URL content type in QR Code Generator, paste the destination and generate a preview. Start with a dark code on a light background. Preserve the blank margin so a scanner can identify the edges. For simple designs, avoid placing large logos or visual elements over the code. Download PNG for a quick proof or SVG for a design workflow that accepts it."] },
      { title: "Test at the actual size", body: ["Print one proof at the size and contrast you plan to use. Scan it with more than one phone and from a realistic distance. Check that the destination opens without an unwanted sign-in or error. Add a short text URL for people who cannot scan the code. A Wi‑Fi or contact code exposes its embedded information to anyone who scans it, so share only details you intend to make public."] },
      {
        title: "Choose a size that will scan",
        body: [
          "What matters is the size of each small square, called a module. A web address of up to 42 characters at error correction level M fits in a grid of 29 × 29 modules. Add the blank margin of four modules on each side and the full width is 37 modules. Printed 37 mm wide, each module is 1 mm.",
          "A longer address needs more modules, so each one gets smaller at the same print size. Shortening the link is often better than enlarging the print. A common rule of thumb is to make the code at least one tenth of the scanning distance, so a poster read from two metres needs a code about 20 cm wide. Confirm that with a printed proof.",
        ],
      },
      {
        title: "Pick the error correction level",
        body: [
          "Error correction lets a code survive some damage. Level M can recover about 15% of the data and suits most clean prints. Level H recovers about 30%, which helps on packaging or tables that get scratched, but it needs more modules. If you choose H, print the code larger.",
        ],
      },
      {
        title: "Check these before you print a batch",
        body: [],
        list: [
          "The link opens on mobile data, not only on your office Wi‑Fi.",
          "The page is readable on a phone and does not ask for a sign-in.",
          "The code is dark on a light background, and the blank margin has not been cropped by the design.",
          "The code is not across a fold, a curved edge or a glossy area that reflects light.",
          "A few words beside the code say what happens after scanning, such as “View our menu”.",
          "You control the domain, so you can redirect the address if the page moves.",
        ],
      },
    ],
    faqs: [
      ["Do these QR codes expire?", "No. They are static, so the address is stored in the code itself. It stops being useful only if the destination stops working."],
      ["Can I see how many people scanned it?", "The code does not count scans. You can use a dedicated page or a campaign parameter in the link and read visits in your own website analytics."],
      ["Should I download PNG or SVG?", "Use SVG for print because it scales without blurring. Use PNG for screens and documents."],
    ],
  },
  {
    slug: "browser-based-pdf-tool-privacy",
    title: "Understanding Privacy in Browser-Based PDF Tools",
    category: "PDF workflows",
    description: "Learn the difference between selecting a local file, making an upload and sharing a generated document.",
    published: firstEdition,
    updated: "2026-12-27",
    tools: ["/tools/pdf/merge", "/tools/pdf/to-text", "/tools/pdf/protect"],
    sections: [
      { title: "The file picker grants local access", body: ["The browser can read a selected file in a page even when the site does not upload it. iUseDaily’s merge processor creates a PDF in browser memory, and PDF to Text reads the existing text layer locally. The site still has to load its pages and assets. Read the Privacy Policy for the separate hosting, search and verification requests."] },
      { title: "What a local download does and does not do", body: ["A generated PDF goes to your browser’s download location. Your operating system, extensions and sync settings can still affect who can access that copy. If you use a shared computer, keep track of any downloads and clipboard content that you choose to create.", "A scanned page may contain no text layer for PDF to Text to read. In that case, plain-text extraction can return little or no output. Use an approved OCR workflow if your organization permits it, and verify the output for sensitive text before sharing it."] },
      { title: "Use an appropriate workflow for sensitive material", body: ["Follow your organization’s rules when handling student records, customer documents or contracts. Test a new workflow with a harmless sample first. If you protect a PDF, open the output in the target reader to verify that it asks for the expected password. Share that password over a separate approved channel and keep the original in the intended storage location."] },
      {
        title: "Check for uploads yourself",
        body: [
          "You do not have to take any website’s word for this, including ours. A desktop browser can show you every request a page makes.",
        ],
        ordered: true,
        list: [
          "Open the tool page and make a harmless test PDF of a few megabytes.",
          "Open the browser’s developer tools and choose the Network tab.",
          "Clear the list, then add your test file and run the tool.",
          "Look at the new requests. Small scripts or fonts loading is normal. A request that sends data about the size of your file is an upload.",
          "Repeat the test after any major change to a tool you rely on.",
        ],
      },
      {
        title: "What local processing does not protect",
        body: [],
        list: [
          "Browser extensions. An extension with permission to read page content may be able to see what is on the page.",
          "Synced folders. If your downloads folder is backed up to a cloud service, the finished file is uploaded by that service.",
          "Document properties. A PDF can carry an author name, a title or the name of the software that made it. Look at the file’s properties before you publish it.",
          "Hidden content. A black box drawn over text may leave the text underneath. Use a proper redaction tool and try to select the covered words afterwards.",
        ],
      },
      {
        title: "Questions to ask about any PDF website",
        body: [
          "Does the page say plainly where the processing happens? If files are uploaded, does it say how long they are kept and who runs the servers? Does it work without an account? A service that uploads files can still be a reasonable choice, but you should know that before you add a contract or an identity document.",
        ],
      },
    ],
    faqs: [
      ["Does HTTPS mean my file stays private?", "HTTPS protects data while it travels. It does not tell you whether a site uploads your file or how long it keeps it."],
      ["Does private browsing hide the files I download?", "No. Private browsing limits history and cookies. Downloaded files stay on the device until you delete them."],
      ["Can I use browser tools for confidential work documents?", "Follow your organization’s rules first. Some require approved software even when the processing is local."],
    ],
  },
  {
    slug: "calculate-loan-emi",
    title: "How to Calculate Loan EMI with Practical Examples",
    seoTitle: "How to Calculate Loan EMI: Worked Examples",
    category: "Calculations",
    description: "Estimate monthly payments, compare terms and understand why a lender’s repayment schedule may differ.",
    published: firstEdition,
    updated: "2026-12-27",
    tools: ["/tools/calculators/loan-emi", "/tools/calculators/percentage"],
    sections: [
      { title: "Gather the three inputs", body: ["Use the principal borrowed, the annual interest rate and the duration. Check whether the quoted rate is fixed or variable and whether fees are added to the amount financed. The calculator estimates a fixed-rate amortizing loan. Convert years to months and divide the annual percentage rate by 1,200 to get the monthly rate as a decimal."] },
      { title: "Work through a monthly payment", body: ["For principal P, monthly rate r and n payments, the formula is P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1). Use P ÷ n when r is zero. With ₹120,000 at an illustrative 12% annual rate over 12 months, r is 0.01, the payment is about ₹10,661.85 a month and total interest is about ₹7,942.26 before fees. The tool’s headline may display a rounded whole-currency amount."] },
      { title: "Compare the term and the total cost", body: ["Run a second calculation holding the principal and rate constant but choosing a longer term. Compare the monthly amount with total interest and total repayment. A lower payment can mean more interest over the life of the loan. Confirm the lender’s quote, fees, rounding rules, rate changes and repayment schedule before making a decision."] },
      {
        title: "See how each payment is split",
        body: [
          "Every payment covers that month’s interest first, and the rest reduces the loan. For the ₹120,000 example at 12% over 12 months, the first three payments of ₹10,661.85 split like this:",
        ],
        list: [
          "Month 1: ₹1,200.00 interest and ₹9,461.85 principal.",
          "Month 2: ₹1,105.38 interest and ₹9,556.47 principal.",
          "Month 3: ₹1,009.82 interest and ₹9,652.03 principal.",
        ],
      },
      {
        title: "What a longer term really costs",
        body: [
          "Take ₹500,000 at 10% a year and change only the term:",
        ],
        list: [
          "3 years: about ₹16,134 a month and ₹80,809 total interest.",
          "5 years: about ₹10,624 a month and ₹137,411 total interest.",
          "7 years: about ₹8,301 a month and ₹197,250 total interest.",
        ],
      },
      {
        title: "How to read that comparison",
        body: [
          "Moving from three years to seven roughly halves the payment but makes the interest almost two and a half times as large. The middle option may suit someone who needs a lower payment but does not want to pay for the longest term.",
          "The rate matters too. At 11% instead of 10%, the five-year loan costs about ₹248 more a month and ₹14,861 more in total. A small difference in the quoted rate is worth negotiating.",
        ],
      },
      {
        title: "Questions to ask the lender",
        body: [],
        list: [
          "Is the rate fixed or floating, and how often can it change?",
          "Is it a reducing-balance rate? A flat rate charges interest on the full original amount throughout, so it costs much more than the same reducing-balance figure.",
          "What are the processing fee, insurance and taxes, and are they added to the loan?",
          "Is there a charge for paying early, and does an early payment reduce the term or the EMI?",
        ],
      },
    ],
    faqs: [
      ["Why is my lender’s EMI slightly different?", "Lenders may round up, count days differently, add fees or start interest on a different date. Compare the full repayment schedule."],
      ["Does paying extra each month help?", "It usually reduces total interest, because interest is charged on a smaller balance. Check the lender’s prepayment rules first."],
      ["Is this financial advice?", "No. These are arithmetic examples. Use your lender’s written terms to make a decision."],
    ],
  },
  {
    slug: "productivity-tools-for-teachers",
    title: "Free Productivity Tools for Teachers and Educational Institutions",
    seoTitle: "Free Productivity Tools for Teachers",
    category: "Work and study",
    description: "Build handouts, review assignment instructions and share classroom resources with everyday browser tools.",
    published: firstEdition,
    updated: "2026-12-27",
    tools: ["/tools/pdf/merge", "/tools/pdf/split", "/tools/text/compare", "/tools/text/word-counter", "/tools/other/qr-generator"],
    sections: [
      { title: "Assemble a packet with a predictable order", body: ["Merge the lesson outline, activity pages and reference sheet. Keep an answer key as a separate file before sharing the student packet. If an existing PDF includes answers on its final two pages, use Split PDF to extract only the pages intended for students. Read through the downloaded copy before posting it."] },
      { title: "Review instructions with a small checklist", body: ["Compare the current assignment instructions with last term’s using Text Compare. Check dates, submission method and grading criteria by hand after reviewing the differences. Use Word Counter on sample responses to see if a suggested length is realistic. Tell students which elements count toward the limit."] },
      { title: "Share a link without hiding the destination", body: ["Create a QR code for a public course resource or approved learning-platform link. Include a readable URL alongside the image and test both from a student view. Avoid putting private student information in QR codes. When processing class materials, check accessibility of the exported documents and follow your institution’s handling rules for personal records."] },
      {
        title: "Build a worksheet packet for one lesson",
        body: [
          "Here is a workflow for a lesson with a two-page outline, a four-page activity and a one-page reading list, plus a separate two-page answer key.",
        ],
        ordered: true,
        list: [
          "Name the files in order, such as 1-outline, 2-activity and 3-reading.",
          "Merge those three into a seven-page student packet.",
          "Merge the packet and the answer key into a second, nine-page teacher copy with a clearly different filename.",
          "Open the student packet and check that it ends at page 7. This is the step that stops an answer key from being shared by accident.",
          "Print one copy in black and white if that is how the class will receive it. Coloured highlights can disappear.",
        ],
      },
      {
        title: "Set a fair word limit",
        body: [
          "Write a sample answer yourself and count it. If a complete answer takes you 180 words, a 150-word limit is probably too tight for students, while 250 leaves room for different approaches.",
          "Word Counter also estimates speaking time at 130 words a minute. A three-minute presentation is therefore about 390 words. Students often draft twice that, so giving the number in advance helps them plan.",
        ],
      },
      {
        title: "Update last year’s material safely",
        body: [
          "Paste the old and new instructions into Text Compare and use word mode. It highlights changed dates and marks, and it also shows what has not changed. An old deadline left in place is easier to spot when you expect it to be highlighted and it is not.",
        ],
      },
      {
        title: "Protect student information",
        body: [],
        list: [
          "Leave names, grades and identification numbers out of files used to test a tool.",
          "Check document properties and filenames as well as the page content before you share.",
          "Send individual feedback through your school’s approved system, not through a public link or QR code.",
        ],
      },
    ],
    faqs: [
      ["Can students use these tools without signing up?", "Yes. The tools do not need an account. Check your school’s policy on websites used in class."],
      ["Do they work on classroom tablets?", "They run in current mobile browsers. Large PDFs can be slow on older tablets, so test one before the lesson."],
    ],
  },
  {
    slug: "generate-strong-passwords",
    title: "How to Generate Strong Passwords and Improve Online Security",
    seoTitle: "How to Generate Strong Passwords",
    category: "Everyday security",
    description: "Generate a unique password, save it in a manager and understand the limits of strength estimates.",
    published: firstEdition,
    updated: "2026-12-27",
    tools: ["/tools/other/password-generator", "/tools/other/password-checker"],
    sections: [
      { title: "Generate a unique password for each account", body: ["Check what length and characters the account accepts, then select a long length and compatible character options in Password Generator. The tool uses the browser’s Web Crypto random number generator. Save the new password in your password manager and avoid reusing it for another service. A manager’s built-in generator can reduce the need to copy passwords."] },
      { title: "Treat the strength checker as an estimate", body: ["Compare invented examples to see why dates, dictionary words and predictable sequences can be weak. A strength score depends on heuristics and assumptions about the attacker. It cannot tell whether a specific password was exposed or how fast a real attacker will guess it. Leave existing account passwords out of demonstration tools."] },
      { title: "Protect the account beyond its password", body: ["Enable multi-factor authentication when offered and prefer phishing-resistant methods such as passkeys where available. Keep recovery codes in a protected location. If a password is shared or compromised, replace it on that account and anywhere else it was reused. Check the destination sign-in page before entering an account password."] },
      {
        title: "Why length beats complexity",
        body: [
          "Password strength can be described in bits of entropy, and each extra bit doubles the number of guesses needed. These figures apply only when every character or word is picked at random:",
        ],
        list: [
          "8 random lowercase letters: about 38 bits.",
          "8 random characters from all 94 keyboard symbols: about 52 bits.",
          "16 random letters and digits: about 95 bits.",
          "20 random letters and digits: about 119 bits.",
          "5 random words from a 7,776-word list: about 65 bits.",
          "6 random words from the same list: about 78 bits.",
        ],
      },
      {
        title: "What those figures mean in practice",
        body: [
          "Adding symbols to an eight-character password gains about 15 bits. Doubling its length with only letters and digits gains far more. If a site rejects symbols, choose a longer password and do not worry about them.",
          "The figures do not apply to passwords people invent. “Summer2026!” has eleven characters and four character types, but it follows a pattern that guessing tools try early.",
        ],
      },
      {
        title: "Choose the right kind of password",
        body: [],
        list: [
          "Accounts saved in a password manager: a random password of 16 characters or more. You will not need to type it.",
          "The password manager itself and your computer login: a passphrase of six random words you can remember. Pick the words with dice or a generator, not from a favourite quote.",
          "Passwords you must read aloud or copy from paper: turn on the option that leaves out look-alike characters such as 0 and O.",
        ],
      },
      {
        title: "Which accounts to fix first",
        body: [
          "Start with your main email account, because it can reset most of your other passwords. Next, change your password manager, bank and phone accounts. After that, replace any password you have used in more than one place. The current NIST guidance advises services against forcing regular changes without a reason, so spend the effort on unique passwords and a second sign-in step.",
        ],
      },
    ],
    faqs: [
      ["How long should a password be?", "For a password stored in a manager, 16 random characters is a sensible starting point. Use more if the site allows it."],
      ["Is it safe to use a password shown on a website, including an example?", "No. Never use a published example. Generate your own."],
      ["Should I test my real password in a strength checker?", "No. Use an invented password with a similar pattern instead."],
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
