import { ArrowRight } from "lucide-react";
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
export const metadata = pageMetadata(
  "/faq",
  "Frequently Asked Questions",
  description,
);

export default function FaqPage() {
  return (
    <div className={`${sectionWidth} py-10 sm:py-16`}>
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Frequently asked questions
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          Find answers about iUseDaily’s free tools, what happens to your files,
          and how to get help.
        </p>
      </header>

      <div className="mx-auto mt-8 max-w-3xl space-y-8 sm:space-y-10">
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
  );
}
