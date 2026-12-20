import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { sectionWidth } from "@/app/components/home/launch-content";
import { indiaLocale, indiaToolsPath } from "@/app/config/site";
import { guidePath, guides } from "@/app/config/guides";
import { tools } from "@/app/config/tools";
import { BreadcrumbStructuredData, pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";

const page = { name: "Online tools for India", href: indiaToolsPath };
const description = "Free online tools for India. Calculate GST in rupees, estimate loan EMIs in INR, and convert India Standard Time to other time zones.";
const breadcrumbs = [{ name: "Tools", href: "/tools" }, page];
const regionalDetails = {
  gst: "Add GST to a base price or work out the tax already included in a total. Enter the rate that applies to your transaction.",
  "loan-emi": "Choose INR and enter the loan amount, annual interest rate, and term to estimate monthly payments and total interest.",
  "time-converter": "Select Asia/Kolkata to compare India Standard Time with another time zone on the date of your meeting or event.",
};
const regionalTools = tools
  .filter((tool) => Object.hasOwn(regionalDetails, tool.id))
  .map((tool) => ({ ...tool, localDescription: regionalDetails[tool.id as keyof typeof regionalDetails] }));

// Tasks that often come up in India; the tools themselves are general-purpose.
const relatedTasks = [
  { href: "/tools/image/compress", title: "Application photos and signatures under a KB limit", text: "Many online application portals ask for a photo or signature below a size such as 20 KB or 50 KB. Set a target size in Image Compressor; it reports whether the file fits." },
  { href: "/tools/image/resize", title: "Exact photo dimensions in pixels", text: "Resize a photo or signature to the width and height stated in the notification, keeping the aspect ratio locked so the face is not stretched." },
  { href: "/tools/pdf/compress", title: "Document uploads with a size limit", text: "Optimise certificates and scanned PDFs, then compare the before and after sizes against the portal’s limit." },
  { href: "/tools/business/document-generator", title: "Invoices and quotations with GST", text: "Create invoices, quotations and receipts in INR with the GST label and the rates you enter, then download a PDF." },
];
const indiaGuideSlugs = ["calculate-gst-in-india", "calculate-loan-emi", "resize-images-for-applications", "compress-image-to-50kb", "compress-pdf-for-applications", "create-quotation-online"];
const indiaGuides = indiaGuideSlugs.flatMap((slug) => guides.find((guide) => guide.slug === slug) ?? []);

export const metadata = pageMetadata(page.href, "Free Online Tools for India – GST, EMI & IST", description, indiaLocale);

export default function IndiaToolsPage() {
  return (
    <div lang={indiaLocale.language} className={`${sectionWidth} py-10 sm:py-16`}>
      <ToolCollectionStructuredData page={page} description={description} items={regionalTools} region={indiaLocale} />
      <BreadcrumbStructuredData items={breadcrumbs} />
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <li><Link href="/tools" className="inline-flex min-h-8 items-center rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Tools</Link></li>
          <li className="flex items-center gap-2" aria-current="page"><ChevronRight aria-hidden="true" className="size-4" /> India</li>
        </ol>
      </nav>

      <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">{page.name}</h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
        Work out GST in Indian rupees, estimate monthly loan payments, and convert between India Standard Time and time zones around the world.
      </p>

      <ul aria-label="Tools for India" className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {regionalTools.map(({ href, name, icon: Icon, localDescription }) => (
          <li key={href}>
            <Link href={href} className="group flex h-full flex-col rounded-2xl border bg-card p-3 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:p-5">
              <span className="flex items-center justify-between gap-4">
                <span className="grid size-10 place-items-center rounded-lg bg-surface-blue text-primary dark:text-blue-300">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-sm font-semibold sm:text-base">{name}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">{localDescription}</p>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="india-tasks" className="mt-12">
        <h2 id="india-tasks" className="text-2xl font-semibold tracking-tight">Other tasks people in India often need</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {relatedTasks.map(({ href, title, text }) => (
            <li key={href} className="rounded-2xl border bg-card p-5">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              <Link href={href} className="mt-2 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary dark:text-blue-300">
                Open {tools.find((tool) => tool.href === href)?.name}<ChevronRight aria-hidden="true" className="size-4" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Photo, signature and document requirements differ between exams, recruitment boards and government services, and they change between notifications. Always follow the official notice for your application. iUseDaily is an independent website and is not affiliated with any government body.
        </p>
      </section>

      <section aria-labelledby="india-guides" className="mt-12">
        <h2 id="india-guides" className="text-2xl font-semibold tracking-tight">Guides</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {indiaGuides.map(({ slug, title, description }) => (
            <li key={slug}>
              <Link href={guidePath(slug)} className="block h-full rounded-2xl border bg-card p-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                <span className="block font-semibold">{title}</span>
                <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">{description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
