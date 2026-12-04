import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { sectionWidth } from "@/app/components/home/launch-content";
import { indiaLocale, indiaToolsPath } from "@/app/config/site";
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

      <ul aria-label="Tools for India" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {regionalTools.map(({ href, name, icon: Icon, localDescription }) => (
          <li key={href}>
            <Link href={href} className="group flex h-full flex-col rounded-2xl border bg-card p-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
              <span className="flex items-center justify-between gap-4">
                <span className="grid size-10 place-items-center rounded-lg bg-surface-blue text-primary dark:text-blue-300">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-semibold">{name}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{localDescription}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
