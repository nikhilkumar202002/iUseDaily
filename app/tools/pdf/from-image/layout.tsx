import Link from "next/link";
import { ToolEditorial } from "@/app/components/tool-detail/tool-editorial";
import { secondaryLink } from "@/app/components/home/launch-content";
import { catalogMetadata, ToolStructuredData } from "@/app/lib/seo";

const path = "/tools/pdf/from-image";
export const metadata = catalogMetadata(path);

const related = [
  ["Merge PDF", "/tools/pdf/merge"],
  ["Compress PDF", "/tools/pdf/compress"],
  ["Image Compressor", "/tools/image/compress"],
  ["Image Resizer", "/tools/image/resize"],
  ["Image Converter", "/tools/image/convert"],
  ["Image Cropper", "/tools/image/crop"],
];

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolStructuredData path={path} />
      {children}
      <section aria-labelledby="images-to-pdf-guide" className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <h2 id="images-to-pdf-guide" className="mb-4 text-xl font-semibold">Preparing photos and scans for a PDF</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold">Scanned documents and assignments</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Capture one page per image, including all four corners. Rotate sideways scans, check the page numbers, then use Fit to page to keep handwriting and notes in the margins visible. If assignment photos have numbered filenames, sort them before checking the order.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Paper size and business records</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Use A4 or US Letter for standard printing, A3 for large layouts, A5 for small handouts or US Legal for recipients who request that format. Original image dimensions gives each image a page sized at one PDF point per pixel plus any margins. Use Auto orientation to keep that page aligned with the image.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Quality and file size</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Start with Original quality for faint text, receipts and detailed scans. If a submission portal has a file-size limit, generate another copy with lower quality and compare the measured size and readability. Fill page can crop edges. Use Fit to page when every detail matters.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Related tools</h3>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
              {related.map(([label, href]) => <li key={href}><Link className={secondaryLink} href={href}>{label}</Link></li>)}
            </ul>
          </div>
        </div>
      </section>
      <ToolEditorial path={path} />
    </>
  );
}
