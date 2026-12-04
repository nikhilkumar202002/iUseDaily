import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Minus, Plus, Search, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { categories, tools, type ToolCategory } from "@/app/config/tools";
import { site } from "@/app/config/site";
import { absoluteUrl, pageMetadata, StructuredData } from "@/app/lib/seo";
import { secondaryLink, sectionWidth } from "@/app/components/home/launch-content";

export const metadata = pageMetadata("/", "Free Online Everyday Tools for PDF, Images & Text", site.description);

const categoryStyles = {
  PDF: { summary: "Merge, split, compress", color: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" },
  Image: { summary: "Resize, crop, convert", color: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" },
  Text: { summary: "Count, clean up, compare", color: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300" },
  Calculators: { summary: "Percentages, dates, more", color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" },
  Other: { summary: "QR codes, passwords, time", color: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
  all: { summary: `Browse all ${tools.length} tools`, color: "bg-muted text-foreground" },
} satisfies Record<ToolCategory | "all", { summary: string; color: string }>;

const categoryOrder = [...categories.slice(1), categories[0]];
const featuredTools = tools.filter(({ featured }) => featured);
const popularTools = tools.filter(({ popular }) => popular).slice(0, 6);

const upcomingProducts = [
  { title: "Personal Life Organizer", href: "/organizer", icon: Workflow, description: "Bring your tasks, notes, schedule, and habits together." },
  { title: "AI Assistant", href: "/ai-assistant", icon: Sparkles, description: "Get help with writing, translation, summaries, and planning." },
];

const questions = [
  { question: "Are the tools really free?", answer: "Yes. You can use all the current tools without an account or subscription." },
  { question: "What happens to my files?", answer: "The tools process your files and text in your browser. If a tool creates a file, you can download it directly from that tool.", href: "/privacy" },
  { question: "Can I use the tools on my phone?", answer: "Yes. Use a current browser on your phone, tablet, or computer. Large files can require more memory than some devices have available." },
  { question: "When will Organizer and AI Assistant be available?", answer: "Both products are planned for future releases. Their preview pages show what’s planned." },
];

const heading = "text-2xl font-semibold tracking-tight sm:text-3xl";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
const card = `group rounded-2xl border bg-card transition-[border-color,box-shadow] hover:border-primary/50 hover:shadow-sm ${focus}`;

export default function Home() {
  return (
    <>
      <StructuredData data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: absoluteUrl("/"), description: site.description }} />

      <section aria-labelledby="home-title"
        className="relative isolate overflow-hidden bg-[#101e43] bg-[radial-gradient(ellipse_at_50%_0%,#234a9c_0%,#162b60_42%,#101e43_78%)] text-white">
        <div aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#bfdbfe18_1px,transparent_1px),linear-gradient(to_bottom,#bfdbfe18_1px,transparent_1px)] bg-size-[44px_44px] mask-[radial-gradient(ellipse_at_top,black,transparent_78%)]" />
        <div className={`${sectionWidth} pt-9 pb-15 text-center sm:pt-16 sm:pb-23 lg:pt-19`}>
          <h1 id="home-title" className="mx-auto max-w-4xl text-[clamp(1.875rem,8.7vw,2.5rem)] leading-[1.06] font-semibold tracking-[-0.05em] text-balance sm:text-[clamp(2.5rem,6vw,4.5rem)]">
            Free online tools for <span className="block text-blue-200">PDFs, images, and more</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-blue-100 sm:mt-5 sm:text-lg">
            Merge PDFs, resize images, count words, and run quick calculations right in your browser.
          </p>

          <form action="/tools" method="get" role="search" aria-label="Find a tool"
            className="mx-auto mt-6 flex max-w-xl items-center gap-1 rounded-xl bg-white p-1.5 text-slate-900 shadow-lg ring-1 ring-white/25 focus-within:ring-2 focus-within:ring-blue-300 sm:mt-8">
            <label className="flex min-w-0 flex-1 items-center gap-2 pl-2.5 sm:gap-3 sm:pl-3">
              <Search className="size-5 shrink-0 text-slate-500" aria-hidden="true" />
              <span className="sr-only">Search tools</span>
              <input type="search" name="q" placeholder="Try “merge PDF”" maxLength={120}
                className="min-h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-slate-500" />
            </label>
            <button type="submit" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-[#2563eb] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:px-5">
              Search <ArrowRight className="hidden size-4 sm:block" aria-hidden="true" />
            </button>
          </form>

          <ul aria-label="Quick tool links" className="mt-4 flex flex-wrap justify-center gap-1.5 text-[11px] font-medium sm:gap-2 sm:text-sm">
            {featuredTools.map(({ href, name }) => (
              <li key={href}>
                <Link href={href}
                  className="inline-flex min-h-8 items-center rounded-full bg-white/10 px-2 text-blue-50 ring-1 ring-white/20 ring-inset transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-200 sm:px-3">
                  {name}
                </Link>
              </li>
            ))}
          </ul>

          <ul aria-label="How the tools work" className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-blue-100 sm:gap-x-5 sm:text-sm">
            <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-blue-300" aria-hidden="true" /> No sign-up</li>
            <li className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-blue-300" aria-hidden="true" /> Files stay on your device</li>
          </ul>
        </div>
      </section>

      <nav aria-label="Browse tool categories" className={`${sectionWidth} relative -mt-9 sm:-mt-11`}>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          {categoryOrder.map(({ id, name, icon: Icon }) => {
            const { summary, color } = categoryStyles[id];
            const href = id === "all" ? "/tools" : { pathname: "/tools", query: { category: id } };
            return (
              <li key={id}>
                <Link href={href} className={`${card} flex h-full flex-col p-3 shadow-sm sm:p-4`}>
                  <span className={`grid size-9 place-items-center rounded-lg ${color}`}><Icon className="size-[18px]" aria-hidden="true" /></span>
                  <span className="mt-2.5 flex items-center justify-between gap-1 text-sm font-semibold">
                    {name}
                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300" aria-hidden="true" />
                  </span>
                  <span className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{summary}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={`${sectionWidth} space-y-12 pt-10 pb-12 sm:space-y-16 sm:pt-14 sm:pb-16`}>
        <section aria-labelledby="popular-title">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 sm:mb-5">
            <h2 id="popular-title" className={heading}>Popular tools</h2>
            <Link href="/tools" className={secondaryLink}>View all tools <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popularTools.map(({ id, href, name, description, category, icon: Icon }) => (
              <li key={id}>
                <Link href={href} className={`${card} flex h-full items-start gap-3.5 p-4 sm:p-5`}>
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${categoryStyles[category].color}`}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold sm:text-base">{name}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
                  </span>
                  <ArrowUpRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="upcoming-title" className="grid items-start gap-4 rounded-2xl border bg-muted p-4 sm:p-6 lg:grid-cols-[0.65fr_1fr_1fr] lg:items-center lg:gap-5">
          <h2 id="upcoming-title" className="text-xl font-semibold tracking-tight sm:text-2xl">Coming to iUseDaily</h2>
          {upcomingProducts.map(({ title, href, icon: Icon, description }) => (
            <Link href={href} key={href} className={`${card} flex h-full items-start gap-3 p-4`}>
              <Icon className="mt-0.5 size-5 shrink-0 text-primary dark:text-blue-300" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
              </span>
              <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300" aria-hidden="true" />
            </Link>
          ))}
        </section>

        <section aria-labelledby="faq-title" className="grid items-start gap-5 lg:grid-cols-[1fr_1.65fr] lg:gap-12">
          <h2 id="faq-title" className={heading}>Frequently asked questions</h2>
          <div className="divide-y rounded-2xl border bg-card">
            {questions.map(({ question, answer, href }) => (
              <details key={question} className="group px-4 sm:px-5">
                <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3.5 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>
                  {question}
                  <Plus className="size-4 shrink-0 text-muted-foreground group-open:hidden" aria-hidden="true" />
                  <Minus className="hidden size-4 shrink-0 text-muted-foreground group-open:block" aria-hidden="true" />
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">
                  {answer}
                  {href && <>{' '}<Link className={`rounded-sm text-primary underline underline-offset-4 dark:text-blue-300 ${focus}`} href={href}>Read about tool data</Link></>}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
