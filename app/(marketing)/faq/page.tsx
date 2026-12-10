import { ArrowRight, CircleHelp } from "lucide-react";
import {
  sectionWidth,
  secondaryLink,
} from "@/app/components/home/launch-content";
import { FaqList } from "@/app/components/layout/faq-list";
import { PublicLink } from "@/app/components/layout/public-link";
import { faqGroups } from "@/app/config/faq";
import { pageMetadata } from "@/app/lib/seo";

const description =
  "Find answers about iUseDaily’s free online tools, browser-based file processing, privacy, supported devices and troubleshooting.";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export const metadata = pageMetadata(
  "/faq",
  "Frequently Asked Questions",
  description,
);

export default function FaqPage() {
  return (
    <div className={`${sectionWidth} py-8 sm:py-12 lg:py-14`}>
      <header className="rounded-3xl border bg-linear-to-br from-surface-blue via-muted to-card px-5 py-7 sm:px-8 sm:py-10">
        <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <CircleHelp className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight sm:text-5xl">
          Frequently asked questions
        </h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground sm:text-lg">
          Find answers about iUseDaily’s free tools, what happens to your files,
          and how to get help.
        </p>
      </header>

      <div className="mt-7 grid items-start gap-7 sm:mt-9 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
        <nav
          aria-labelledby="faq-topics"
          className="min-w-0 rounded-2xl border bg-muted p-4 lg:sticky lg:top-20"
        >
          <h2 id="faq-topics" className="px-2 font-semibold">
            Browse by topic
          </h2>
          <ul className="mt-2 flex gap-2 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-2 lg:grid lg:gap-0.5 lg:overflow-visible lg:p-0">
            {faqGroups.map(({ id, title }) => (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  className={`block rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground hover:bg-card hover:text-primary-text max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:rounded-full max-lg:border max-lg:bg-card max-lg:px-3 max-lg:whitespace-nowrap ${focus}`}
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-8 sm:space-y-10">
          {faqGroups.map(({ id, title, entries }) => (
            <section key={id} aria-labelledby={id}>
              <h2
                id={id}
                className="mb-3 scroll-mt-24 text-xl font-semibold tracking-tight sm:mb-4 sm:text-2xl"
              >
                {title}
              </h2>
              <FaqList entries={entries} />
            </section>
          ))}

          <section
            aria-labelledby="faq-contact"
            className="rounded-2xl border bg-muted p-5 sm:p-6"
          >
            <h2
              id="faq-contact"
              className="text-xl font-semibold tracking-tight"
            >
              Still have questions?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Browse our guides for step-by-step help or contact us to report an
              issue.
            </p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              <PublicLink href="/tools" className={secondaryLink}>
                Explore all tools{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </PublicLink>
              <PublicLink href="/guides" className={secondaryLink}>
                Browse guides{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </PublicLink>
              <PublicLink href="/contact" className={secondaryLink}>
                Contact us <ArrowRight className="size-4" aria-hidden="true" />
              </PublicLink>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
