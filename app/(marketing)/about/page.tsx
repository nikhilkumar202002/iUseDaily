import Link from "next/link";
import { ArrowRight, ArrowUpRight, CircleCheck, Laptop, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { launchButton, secondaryLink, sectionWidth } from "@/app/components/home/launch-content";
import { BrandLogo } from "@/app/components/layout/brand-logo";
import { site } from "@/app/config/site";
import { categories, tools } from "@/app/config/tools";
import { pageMetadata } from "@/app/lib/seo";

const description = "Learn what iUseDaily offers, how its free PDF, image, text, calculator, data, business and developer tools process files in your browser, and how to reach us.";
export const metadata = pageMetadata("/about", "About Us – How iUseDaily’s Free Tools Work", description);

const principles = [
  {
    icon: CircleCheck,
    title: "Free and open to everyone",
    description: "Choose a tool and start right away. The current tools are free to use without an account or subscription.",
  },
  {
    icon: ShieldCheck,
    title: "Files are processed locally",
    description: "The tools process files and text in your browser. If a tool creates a file, you download it directly from the page.",
  },
  {
    icon: Laptop,
    title: "Use the browser you already have",
    description: "Open iUseDaily in a current browser on your phone, tablet, or computer.",
  },
];

const plannedProducts = [
  {
    icon: Workflow,
    title: "Personal Life Organizer",
    href: "/organizer",
    description: "A place to manage tasks, notes, schedules, and habits together.",
  },
  {
    icon: Sparkles,
    title: "AI Assistant",
    href: "/ai-assistant",
    description: "Help with writing, translation, document summaries, and planning.",
  },
];

const heading = "text-2xl font-semibold tracking-tight sm:text-3xl";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default function AboutPage() {
  return (
    <>
      <section aria-labelledby="about-title" className="border-b">
        <div className={`${sectionWidth} grid items-center gap-8 py-10 sm:gap-10 sm:py-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:py-18`}>
          <div>
            <p className="text-sm font-semibold text-primary dark:text-blue-300">About iUseDaily</p>
            <h1 id="about-title" className="mt-3 max-w-2xl text-4xl leading-[1.06] font-semibold tracking-[-0.045em] text-balance sm:text-5xl lg:text-6xl">
              Simple tools for everyday work.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:mt-5 sm:text-lg">
              iUseDaily gives you one place to merge PDFs, resize images, edit text, and do quick calculations. Pick a free tool and get to work right in your browser.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 sm:mt-6">
              <Link href="/tools" className={launchButton}>Explore free tools <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <Link href="/contact" className={secondaryLink}>Contact us</Link>
            </div>
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="relative isolate grid min-h-32 place-items-center overflow-hidden border-b bg-muted px-6 sm:min-h-44">
              <div aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_center,black,transparent_72%)] opacity-70" />
              <BrandLogo alt="iUseDaily" className="w-full max-w-68 drop-shadow-sm" sizes="(max-width: 350px) calc(100vw - 80px), 272px" />
            </div>
            <nav aria-label="Everyday Tools categories" className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="text-base font-semibold">Everyday Tools</h2>
                <p className="text-xs text-muted-foreground">{tools.length} free tools</p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {categories.filter(({ id }) => id !== "all").map(({ id, name, href, icon: Icon }) => (
                  <li key={id}>
                    <Link href={href}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border bg-muted px-2.5 text-sm font-medium transition-colors hover:bg-surface-blue ${focus}`}>
                      <Icon className="size-4 shrink-0 text-primary dark:text-blue-300" aria-hidden="true" />
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </section>

      <div className={`${sectionWidth} space-y-12 py-10 sm:space-y-16 sm:py-14`}>
        <section aria-labelledby="about-mission" className="max-w-3xl space-y-3 leading-relaxed text-muted-foreground">
          <h2 id="about-mission" className={`${heading} text-foreground`}>Why we built iUseDaily</h2>
          <p>iUseDaily is an independent digital productivity platform. We built it for the small jobs that interrupt a day: putting pages in order before an upload, getting a photo into the right format, cleaning a list or checking a calculation.</p>
          <p>Our mission is to make useful digital tools easy to find and use for students, educators, developers, creators and businesses in India and around the world. The current collection covers {tools.length} utilities across PDF, image and text editing, calculators and everyday tasks.</p>
          <p>We aim to keep workflows simple and usable across devices, with clear instructions and predictable controls. Selected files are processed by the tools in your browser. We improve the platform by reviewing outputs, fixing reported issues and adding guidance where tools have practical limits.</p>
          <p>Send questions and suggestions to <a href={site.contactEmailHref} className="rounded-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-blue-300">{site.contactEmail}</a>.</p>
        </section>

        <section aria-labelledby="about-principles">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-5 sm:mb-5">
            <h2 id="about-principles" className={heading}>How the tools work</h2>
            <Link href="/privacy" className={secondaryLink}>Privacy Policy <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <ul className="grid gap-3 md:grid-cols-3">
            {principles.map(({ icon: Icon, title, description }) => (
              <li key={title} className="rounded-2xl border bg-card p-4 sm:p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-surface-blue text-primary dark:text-blue-300">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="about-upcoming" className="grid gap-4 rounded-2xl border bg-muted p-4 sm:gap-5 sm:p-6 lg:grid-cols-[0.7fr_1.3fr] lg:items-center">
          <h2 id="about-upcoming" className={heading}>What’s coming next</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {plannedProducts.map(({ icon: Icon, title, href, description }) => (
              <li key={href}>
                <Link href={href} className={`group flex h-full items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-surface-blue ${focus}`}>
                  <Icon className="mt-0.5 size-5 shrink-0 text-primary dark:text-blue-300" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
                  </span>
                  <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary dark:group-hover:text-blue-300" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
