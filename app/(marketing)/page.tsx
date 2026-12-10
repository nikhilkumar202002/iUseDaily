import Link from "next/link";
import { guidePath, guides } from "@/app/config/guides";
import { site } from "@/app/config/site";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  Check,
  CodeXml,
  GraduationCap,
  LayoutGrid,
  Minus,
  MonitorSmartphone,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { developerPath } from "@/app/config/developer-tools";
import { categories, tools, type ToolCategory } from "@/app/config/tools";
import { pageMetadata, SiteStructuredData } from "@/app/lib/seo";
import {
  secondaryLink,
  sectionWidth,
} from "@/app/components/home/launch-content";
import { HomeSearchInput } from "./home-search-input";

const homeDescription = `Explore ${tools.length} free tools for PDFs, images, text, calculations, spreadsheets, code and business documents. Process files in your browser without signing up.`;
export const metadata = {
  ...pageMetadata(
    "/",
    "Free Online Tools for Work, Study & Everyday Life",
    homeDescription,
  ),
  other: { "google-adsense-account": site.adsensePublisherId },
};

const categoryStyles = {
  PDF: {
    summary: "Merge, split, compress",
    color: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  },
  Image: {
    summary: "Resize, crop, convert",
    color: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  },
  Text: {
    summary: "Count, clean up, compare",
    color:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
  },
  Calculators: {
    summary: "Percentages, dates, more",
    color:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  Other: {
    summary: "QR codes, passwords, time",
    color:
      "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  Data: {
    summary: "Clean and compare spreadsheets",
    color: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
  },
  Business: {
    summary: "Documents and product labels",
    color: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300",
  },
  Developer: {
    summary: "JSON, JWT, regex and formatters",
    color:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  },
  all: {
    summary: `Browse all ${tools.length} tools`,
    color: "bg-muted text-foreground",
  },
} satisfies Record<ToolCategory | "all", { summary: string; color: string }>;

const categoryOrder = [...categories.slice(1), categories[0]];
const featuredTools = tools.filter(({ featured }) => featured);
const popularTools = tools.filter(({ popular }) => popular).slice(0, 6);

const upcomingProducts = [
  {
    title: "Personal Life Organizer",
    href: "/organizer",
    icon: Workflow,
    description: "Bring your tasks, notes, schedule, and habits together.",
  },
  {
    title: "AI Assistant",
    href: "/ai-assistant",
    icon: Sparkles,
    description: "Get help with writing, translation, summaries, and planning.",
  },
];

const questions = [
  {
    question: "Are the tools really free?",
    answer:
      "Yes. You can use all the current tools without an account or subscription.",
  },
  {
    question: "What happens to my files?",
    answer:
      "The tools process your files and text in your browser. If a tool creates a file, you can download it directly from that tool.",
    href: "/privacy",
  },
  {
    question: "Can I use the tools on my phone?",
    answer:
      "Yes. Use a current browser on your phone, tablet, or computer. Large files can require more memory than some devices have available.",
  },
  {
    question: "When will Organizer and AI Assistant be available?",
    answer:
      "Both products are planned for future releases. Their preview pages show what’s planned.",
  },
];

const benefits = [
  {
    label: "Free to use",
    detail: "Open any tool without an account or subscription.",
    icon: Check,
  },
  {
    label: "In-browser processing",
    detail: "Process files and text directly on your device.",
    icon: ShieldCheck,
  },
  {
    label: "Works across devices",
    detail: "Use your phone, tablet or computer without installing software.",
    icon: MonitorSmartphone,
  },
  {
    label: "Guidance built in",
    detail: "Check instructions, examples and limits before you start.",
    icon: BookOpen,
  },
];

const audiences = [
  {
    label: "Students and educational institutions",
    use: "Package assignments, check application images and split reading packets into the pages you need.",
    icon: GraduationCap,
    category: "PDF",
    action: "Merge PDFs",
    href: "/tools/pdf/merge",
  },
  {
    label: "Teachers and trainers",
    use: "Merge worksheets, compare lesson instructions and create QR codes for shared class resources.",
    icon: BookOpen,
    category: "Text",
    action: "Create a QR code",
    href: "/tools/other/qr-generator",
  },
  {
    label: "Developers and IT teams",
    use: "Format and compare JSON, decode JWTs and test regular expressions in your browser.",
    icon: CodeXml,
    category: "Developer",
    action: "Format JSON",
    href: developerPath("json-formatter"),
  },
  {
    label: "Designers and content creators",
    use: "Crop previews, resize visual assets and check caption lengths before publishing.",
    icon: Palette,
    category: "Image",
    action: "Resize an image",
    href: "/tools/image/resize",
  },
  {
    label: "Businesses and office professionals",
    use: "Create invoices and quotations, clean spreadsheets, print barcode labels and combine reports.",
    icon: BriefcaseBusiness,
    category: "Business",
    action: "Create an invoice",
    href: "/tools/business/document-generator",
  },
  {
    label: "Freelancers and e-commerce sellers",
    use: "Prepare product photos in bulk, remove backgrounds, send quotations and make QR codes for menus or services.",
    icon: ShoppingBag,
    category: "Other",
    action: "Open Product Image Studio",
    href: "/tools/image/product-image-studio",
  },
  {
    label: "Everyday users",
    use: "Check the time in another city, work out a sale price or turn photos of receipts into one PDF.",
    icon: Calculator,
    category: "Calculators",
    action: "Calculate a discount",
    href: "/tools/calculators/discount",
    featured: true,
  },
] satisfies {
  label: string;
  use: string;
  icon: LucideIcon;
  category: ToolCategory;
  action: string;
  href: string;
  featured?: boolean;
}[];

const workflows = [
  {
    href: "/tools/pdf/from-image",
    label: "Combine photos into one PDF",
    detail:
      "Put scans or receipts in order, choose a page size and download one file.",
  },
  {
    href: "/guides/resize-images-for-applications",
    label: "Prepare an application image",
    detail:
      "Match the requested pixels and format, then compare the result with the upload limit.",
  },
  {
    href: "/tools/calculators/discount",
    label: "Compare a sale price",
    detail:
      "Calculate discounts in the order they are applied and check the final total.",
  },
  {
    href: "/tools/other/qr-generator",
    label: "Share a business link",
    detail:
      "Create a QR code for a public URL and scan a proof before printing.",
  },
  {
    href: "/tools/text/word-counter",
    label: "Check a report’s length",
    detail:
      "Count the body text separately when references and captions are excluded.",
  },
  {
    href: "/guides/jpg-png-webp",
    label: "Export a web image",
    detail:
      "Choose a format based on the content, transparency and destination.",
  },
];

const heading = "text-2xl font-semibold tracking-tight sm:text-3xl";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
const card = `group rounded-2xl border bg-card transition-[border-color,box-shadow] hover:border-primary/50 hover:shadow-sm ${focus}`;

export default function Home() {
  return (
    <>
      <SiteStructuredData />
      <script
        async
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsensePublisherId}`}
        crossOrigin="anonymous"
      />

      <section aria-labelledby="home-title">
        <div
          className={`${sectionWidth} pt-9 pb-6 text-center sm:pt-16 sm:pb-12 lg:pt-19`}
        >
          <h1
            id="home-title"
            className="mx-auto max-w-6xl text-[clamp(1.25rem,6vw,4.5rem)] leading-[1.06] font-semibold tracking-[-0.05em]"
          >
            <span className="block whitespace-nowrap">
              Free online tools for
            </span>{" "}
            <span className="block whitespace-nowrap text-primary dark:text-blue-300">
              work, study and everyday life
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:mt-5 sm:text-lg">
            Merge PDFs, resize images, format JSON, clean spreadsheets and
            create invoices right in your browser.
          </p>

          <form
            action="/tools"
            method="get"
            role="search"
            aria-label="Find a tool"
            className="mx-auto mt-6 flex max-w-xl items-center gap-1 rounded-xl bg-card p-1.5 shadow-sm ring-1 ring-border focus-within:ring-2 focus-within:ring-primary sm:mt-8"
          >
            <label className="flex min-w-0 flex-1 items-center gap-2 pl-2.5 sm:gap-3 sm:pl-3">
              <Search
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="sr-only">Search tools</span>
              <HomeSearchInput />
            </label>
            <button
              type="submit"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-[#2563eb] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5"
            >
              Search{" "}
              <ArrowRight
                className="hidden size-4 sm:block"
                aria-hidden="true"
              />
            </button>
          </form>

          <ul
            aria-label="Quick tool links"
            className="mt-4 flex flex-wrap justify-center gap-1.5 text-[11px] font-medium sm:gap-2 sm:text-sm"
          >
            {featuredTools.map(({ href, name }) => (
              <li key={href}>
                <a
                  href={href}
                  className="inline-flex min-h-8 items-center rounded-full bg-muted px-2 ring-1 ring-border ring-inset transition-colors hover:bg-surface-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-3"
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>

          <ul
            aria-label="How the tools work"
            className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground sm:gap-x-5 sm:text-sm"
          >
            <li className="inline-flex items-center gap-1.5">
              <Check
                className="size-4 text-primary dark:text-blue-300"
                aria-hidden="true"
              />{" "}
              No sign-up
            </li>
            <li className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="size-4 text-primary dark:text-blue-300"
                aria-hidden="true"
              />{" "}
              Files processed in your browser
            </li>
          </ul>
        </div>
      </section>

      <nav aria-label="Browse tool categories" className={sectionWidth}>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          {categoryOrder.map(({ id, name, href, icon: Icon }) => {
            const { summary, color } = categoryStyles[id];
            return (
              <li key={id}>
                <a
                  href={href}
                  className={`${card} flex h-full flex-col p-3 shadow-sm sm:p-4`}
                >
                  <span
                    className={`grid size-9 place-items-center rounded-lg ${color}`}
                  >
                    <Icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <span className="mt-2.5 flex items-center justify-between gap-1 text-sm font-semibold">
                    {name}
                    <ArrowUpRight
                      className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {summary}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div
        className={`${sectionWidth} space-y-12 pt-10 pb-12 sm:space-y-16 sm:pt-14 sm:pb-16`}
      >
        <section aria-labelledby="popular-title">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 sm:mb-5">
            <h2 id="popular-title" className={heading}>
              Popular tools
            </h2>
            <a href="/tools" className={secondaryLink}>
              View all tools{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popularTools.map(
              ({ id, href, name, description, category, icon: Icon }) => (
                <li key={id}>
                  <a
                    href={href}
                    className={`${card} flex h-full items-start gap-3.5 p-4 sm:p-5`}
                  >
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-xl ${categoryStyles[category].color}`}
                    >
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold sm:text-base">
                        {name}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                        {description}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300"
                    />
                  </a>
                </li>
              ),
            )}
          </ul>
        </section>

        <section
          aria-labelledby="why-title"
          className="grid items-center gap-6 rounded-2xl border bg-linear-to-br from-surface-blue via-muted to-card p-4 shadow-sm sm:gap-8 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-10 lg:p-9"
        >
          <div className="px-1 sm:px-0">
            <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <LayoutGrid className="size-5" aria-hidden="true" />
            </span>
            <h2 id="why-title" className={`${heading} mt-4`}>
              Why choose iUseDaily?
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Find {tools.length} tools for PDFs, images, text, calculations,
              spreadsheets, business documents and code in one place.
            </p>
            <a
              href="/tools"
              className={`mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-card px-3.5 text-sm font-semibold text-primary-text shadow-sm ring-1 ring-border transition-colors hover:bg-surface-blue ${focus}`}
            >
              Explore all tools
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>

          <ul className="grid gap-px overflow-hidden rounded-xl border bg-border shadow-sm sm:grid-cols-2">
            {benefits.map(({ label, detail, icon: Icon }) => (
              <li
                key={label}
                className="flex items-start gap-3 bg-card p-4 sm:p-5"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-blue text-primary-text">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{label}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="audiences-title">
          <h2 id="audiences-title" className={heading}>
            Who can use iUseDaily?
          </h2>
          <ul className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2 lg:grid-cols-3">
            {audiences.map(
              ({ label, use, icon: Icon, category, action, href, featured }) => (
                <li
                  key={label}
                  className={featured ? "sm:col-span-full" : undefined}
                >
                  <a
                    href={href}
                    className={`${card} flex h-full flex-col gap-3 p-4 sm:p-5 ${featured ? "bg-linear-to-r from-muted to-card sm:flex-row sm:items-center sm:gap-4" : ""}`}
                  >
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-xl ${categoryStyles[category].color}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold">{label}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {use}
                      </p>
                    </div>
                    <span
                      className={`mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary-text group-hover:underline group-hover:underline-offset-4 ${featured ? "sm:mt-0 sm:ml-auto sm:shrink-0" : ""}`}
                    >
                      {action}
                      <ArrowUpRight
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </span>
                  </a>
                </li>
              ),
            )}
          </ul>
        </section>

        <section aria-labelledby="workflows-title">
          <h2 id="workflows-title" className={heading}>
            Everyday workflows
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {workflows.map(({ href, label, detail }) => (
              <li key={href}>
                <a href={href} className={`${card} block h-full p-4`}>
                  <span className="block font-semibold">{label}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                    {detail}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="processing-title"
          className="rounded-2xl border bg-muted p-5 sm:p-7"
        >
          <h2 id="processing-title" className={heading}>
            Browser-based processing
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
            The tools process selected files and inputs in the browser and
            provide downloads through your device. The website still receives
            ordinary requests for pages and assets. Large documents or images
            can exceed available browser memory, so keep originals and process
            smaller batches when needed.
          </p>
          <a href="/privacy" className={secondaryLink}>
            Read the Privacy Policy{" "}
            <ArrowRight aria-hidden="true" className="size-4" />
          </a>
        </section>

        <section aria-labelledby="home-guides-title">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="home-guides-title" className={heading}>
              Educational guides
            </h2>
            <Link href="/guides" className={secondaryLink}>
              View all guides{" "}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guides.slice(0, 3).map(({ title, slug, description }) => (
              <li key={slug}>
                <a
                  href={guidePath(slug)}
                  className={`${card} block h-full p-4`}
                >
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="faq-title"
          className="grid items-start gap-5 lg:grid-cols-[1fr_1.65fr] lg:gap-12"
        >
          <h2 id="faq-title" className={`${heading} scroll-mt-24`}>
            Frequently asked questions
          </h2>
          <div className="divide-y rounded-2xl border bg-card">
            {questions.map(({ question, answer, href }) => (
              <details key={question} className="group px-4 sm:px-5">
                <summary
                  className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3.5 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focus}`}
                >
                  {question}
                  <Plus
                    className="size-4 shrink-0 text-muted-foreground group-open:hidden"
                    aria-hidden="true"
                  />
                  <Minus
                    className="hidden size-4 shrink-0 text-muted-foreground group-open:block"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">
                  {answer}
                  {href && (
                    <>
                      {" "}
                      <a
                        className={`rounded-sm text-primary underline underline-offset-4 dark:text-blue-300 ${focus}`}
                        href={href}
                      >
                        Read the Privacy Policy
                      </a>
                    </>
                  )}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="upcoming-title"
          className="scroll-mt-24 grid items-start gap-4 rounded-2xl border bg-muted p-4 sm:p-6 lg:grid-cols-[0.65fr_1fr_1fr] lg:items-center lg:gap-5"
        >
          <h2
            id="upcoming-title"
            className="text-xl font-semibold tracking-tight sm:text-2xl"
          >
            Product roadmap
          </h2>
          {upcomingProducts.map(({ title, href, icon: Icon, description }) => (
            <a
              href={href}
              key={href}
              className={`${card} flex h-full items-start gap-3 p-4`}
            >
              <Icon
                className="mt-0.5 size-5 shrink-0 text-primary dark:text-blue-300"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {description}
                </span>
              </span>
              <ArrowRight
                className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300"
                aria-hidden="true"
              />
            </a>
          ))}
        </section>
      </div>
    </>
  );
}
