import { PublicLink as Link } from "./public-link";
import { ArrowRight, LayoutGrid, ShieldCheck } from "lucide-react";
import { indiaToolsPath, site } from "@/app/config/site";
import { categories } from "@/app/config/tools";
import { BrandLogo } from "./brand-logo";
import { CookiePreferencesLink } from "./cookie-consent";

const navigation = [
  {
    title: "Tools",
    links: [
      ...categories.map(({ id, name, href }) => ({ label: name, href: id === "all" ? "/tools" : href })),
      { label: "Tools for India", href: indiaToolsPath },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Guides", href: "/guides" },
      { label: "Popular tools", href: "/#popular-title" },
      { label: "FAQs", href: "/#faq-title" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Contact Us", href: "/contact" },
      { label: "Product roadmap", href: "/#upcoming-title" },
    ],
  },
  { title: "Legal", links: site.legal },
];

const linkFocus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
const navLink = `inline-flex min-h-8 items-center rounded-sm py-1 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline ${linkFocus}`;

export function Footer() {
  return (
    <footer className="border-t bg-muted">
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <section aria-labelledby="footer-tools-title"
          className="relative isolate flex flex-col gap-5 overflow-hidden rounded-2xl bg-linear-to-br from-[#172554] via-[#1e3a8a] to-[#1d4ed8] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-3/5 bg-[linear-gradient(to_right,#ffffff18_1px,transparent_1px),linear-gradient(to_bottom,#ffffff18_1px,transparent_1px)] bg-size-[24px_24px] mask-linear-90 mask-linear-from-transparent mask-linear-to-black" />
          <div className="flex items-start gap-3.5 sm:items-center sm:gap-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/25 ring-inset sm:size-12">
              <LayoutGrid className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="footer-tools-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
                Find the right tool for the job
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-blue-100">
                Open a tool and get started without an account.
              </p>
            </div>
          </div>
          <Link href="/tools"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-blue-950 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            Explore free tools <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>

        <div className="grid gap-8 py-9 lg:grid-cols-[1fr_1.55fr] lg:gap-12 lg:py-12">
          <div>
            <Link href="/" aria-label="iUseDaily home"
              className={`inline-flex min-h-11 items-center rounded-xl ${linkFocus}`}>
              <BrandLogo alt="iUseDaily" className="w-44" sizes="176px" />
            </Link>
            <p className="mt-3 text-sm font-semibold">{site.tagline}</p>
            <p className="mt-1 max-w-2xs text-sm leading-relaxed text-muted-foreground">
              Free online tools for PDFs, images, text, and everyday calculations.
            </p>
            <a href={site.contactEmailHref}
              className={`mt-2 inline-flex min-h-8 max-w-full items-center rounded-sm text-sm break-all text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline ${linkFocus}`}>
              {site.contactEmail}
            </a>
            <nav aria-label="Social media" className="mt-3">
              <ul className="flex flex-wrap gap-x-4">
                {site.socials.map(({ href, label }) => (
                  <li key={label}>
                    <a href={href}
                      className={`inline-flex min-h-8 items-center rounded-sm text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline ${linkFocus}`}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-5 sm:grid-cols-4 sm:gap-6">
            {navigation.map(({ title, links }) => (
              <div key={title}>
                <h2 className="mb-2 text-[13px] font-semibold sm:text-sm">{title}</h2>
                <ul>
                  {links.map(({ href, label }) => (
                    <li key={label}>
                      <Link href={href}
                        className={navLink}>
                        {label}
                      </Link>
                    </li>
                  ))}
                  {title === "Legal" && <li><CookiePreferencesLink className={navLink} /></li>}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-4 text-xs text-muted-foreground">
          <p>© 2026 {site.name}. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 shrink-0 text-primary dark:text-blue-300" aria-hidden="true" />
            Tools run in your browser
          </p>
        </div>
      </div>
    </footer>
  );
}
