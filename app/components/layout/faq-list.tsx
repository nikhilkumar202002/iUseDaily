import { ChevronDown } from "lucide-react";
import { PublicLink } from "./public-link";
import type { FaqEntry } from "@/app/config/faq";

export function FaqList({
  entries,
  openFirst = false,
}: {
  entries: readonly FaqEntry[];
  openFirst?: boolean;
}) {
  return (
    <div className="divide-y rounded-2xl border bg-card">
      {entries.map(({ question, answer, link }, index) => (
        <details
          key={question}
          open={openFirst && index === 0 ? true : undefined}
          className="group px-4 sm:px-5"
        >
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
            />
          </summary>
          <div className="pb-4 text-sm leading-relaxed text-muted-foreground">
            <p>{answer}</p>
            {link && (
              <PublicLink
                href={link.href}
                prefetch={false}
                className="mt-2 inline-block rounded-sm font-medium text-primary-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {link.label}
              </PublicLink>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
