import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Laptop, Search, Shield, Sparkles, Workflow } from "lucide-react";
import { categories, tools, type Tool } from "@/app/config/tools";
import { site } from "@/app/config/site";
import { absoluteUrl, pageMetadata, StructuredData } from "@/app/lib/seo";
import { ComingSoon, launchButton, secondaryLink, sectionWidth } from "@/app/components/home/launch-content";

export const metadata = pageMetadata("/", "Free Online Everyday Tools for PDF, Images & Text", site.description);

const categoryDescriptions = {
  PDF: "Merge, split, compress, and convert PDFs.",
  Image: "Resize, crop, compress, and convert images.",
  Text: "Count words, compare drafts, and clean up text.",
  Calculators: "Work out percentages, dates, and everyday numbers.",
  Other: "Make QR codes, check passwords, and convert time zones.",
};

const shortcuts = ["/tools/pdf/merge", "/tools/image/resize", "/tools/text/word-counter"];
const sectionTitle = "text-2xl font-semibold tracking-tight sm:text-3xl";
const card = "rounded-xl border bg-card transition-colors hover:border-primary/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default function Home() {
  const popular = tools.filter(({ popular }) => popular).slice(0, 6);
  return (
    <>
      <StructuredData data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: absoluteUrl("/"), description: site.description }} />
      <section className="border-b bg-muted/65">
        <div className={`${sectionWidth} grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.25fr_0.75fr] lg:gap-14 lg:py-20`}>
          <div className="min-w-0">
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.06] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Get everyday tasks done.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Free online tools for PDFs, images, text, calculations, and more. Open a tool and get to work in your browser.
            </p>
            <Link href="/tools" className={`${launchButton} mt-6`}>Explore Free Tools <ArrowRight className="size-4" aria-hidden="true" /></Link>
            <form action="/tools" method="get" role="search" aria-label="Find an Everyday Tool"
              className="mt-7 flex max-w-xl items-stretch rounded-xl border bg-card p-1.5 shadow-sm focus-within:border-primary">
              <label className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">Search tools</span>
                <input type="search" name="q" placeholder="Try PDF, resize, or word count" maxLength={120}
                  className="min-h-10 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
              </label>
              <button type="submit" className="rounded-lg bg-muted px-3 text-sm font-semibold hover:bg-surface-blue focus-visible:outline-2 focus-visible:outline-primary">Search</button>
            </form>
          </div>
          <section aria-labelledby="quick-tools-title" className="min-w-0 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="quick-tools-title" className="font-semibold">Start with a tool</h2>
              <span className="text-xs text-muted-foreground">{tools.length} tools available</span>
            </div>
            <ul className="mt-3 divide-y">
              {shortcuts.map((href) => tools.find((tool) => tool.href === href)).filter((tool): tool is Tool => !!tool)
                .map(({ id, name, icon: Icon, category, href }) => <li key={id}>
                  <Link className="group flex min-h-16 items-center gap-3 rounded-lg px-1.5 hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary" href={href}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-blue text-primary dark:text-blue-300">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{name}</span>
                      <span className="block text-xs text-muted-foreground">{category}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300" aria-hidden="true" />
                  </Link>
                </li>)}
            </ul>
          </section>
        </div>
      </section>

      <div className={`${sectionWidth} space-y-14 py-12 sm:space-y-18 sm:py-16`}>
        <section aria-labelledby="popular-title">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-1">
            <h2 id="popular-title" className={sectionTitle}>Popular tools</h2>
            <Link href="/tools" className={secondaryLink}>View all tools <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map(({ id, href, name, description, icon: Icon }) => (
              <Link key={id} href={href} className={`${card} flex min-w-0 items-start gap-3 p-4`}>
                <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary dark:text-blue-300" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{name}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
                </span>
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="categories-title">
          <h2 id="categories-title" className={`${sectionTitle} mb-5`}>Browse by category</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            {categories.map(({ id, name, icon: Icon }) => id === "all" ? null : (
              <Link className={`${card} min-w-0 p-4`} key={id} href={`/tools?category=${encodeURIComponent(id)}`}>
                <Icon aria-hidden="true" className="mb-3 size-5 text-primary dark:text-blue-300" />
                <h3 className="font-semibold">{name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{categoryDescriptions[id]}</p>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="benefits-title" className="rounded-2xl border bg-muted/75 p-5 sm:p-8">
          <h2 id="benefits-title" className={`${sectionTitle} mb-5`}>How Everyday Tools work</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <Laptop className="mb-2 size-5 text-primary dark:text-blue-300" aria-hidden="true" />
              <h3 className="font-semibold">Use your browser</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Open a tool on your computer or phone and start with the files or text you already have.</p>
            </div>
            <div>
              <BadgeCheck className="mb-2 size-5 text-primary dark:text-blue-300" aria-hidden="true" />
              <h3 className="font-semibold">Start without an account</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Everyday Tools are free to use without a sign-in or subscription.</p>
            </div>
            <div>
              <Shield className="mb-2 size-5 text-primary dark:text-blue-300" aria-hidden="true" />
              <h3 className="font-semibold">Local processing</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">The current tools process your inputs in your browser and generate downloads there.</p>
              <Link href="/privacy" className={secondaryLink}>Read about tool data <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="upcoming-title">
          <h2 id="upcoming-title" className={`${sectionTitle} mb-5`}>Upcoming products</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { title: "Personal Life Organizer", href: "/organizer", icon: Workflow, text: "Plan your day with tasks, notes, scheduling, and habits in one place." },
              { title: "AI Assistant", href: "/ai-assistant", icon: Sparkles, text: "Get help with writing, translation, summaries, and everyday planning." },
            ].map(({ title, href, icon: Icon, text }) => (
              <Link href={href} key={href} className={`${card} p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2">
                  <Icon className="size-5 text-primary dark:text-blue-300" aria-hidden="true" /><ComingSoon />
                </div>
                <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary dark:text-blue-300">Learn more <ArrowRight className="size-4" aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq-title" className="grid gap-5 md:grid-cols-[1fr_2fr]">
          <h2 id="faq-title" className={`${sectionTitle} scroll-mt-24`}>Frequently asked questions</h2>
          <div className="divide-y rounded-xl border bg-card">
            {[
              ["Are the tools free?", "Yes. You can open and use the current Everyday Tools for free without creating an account."],
              ["Where are my files processed?", "The current tools process your files or text in your browser. When a tool creates a file, you can download it from that tool."],
              ["Which devices can I use?", "Use a current browser on a computer or phone. Processing large files can require more memory than a mobile device has available."],
              ["When will Organizer and AI Assistant be available?", "Both products are planned for future releases. Their preview pages show what is planned. Release dates have yet to be announced."],
            ].map(([question, answer]) => (
              <details key={question} className="px-4">
                <summary className="cursor-pointer rounded py-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">{question}</summary>
                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
