import { Minus, Plus } from "lucide-react";
import { PublicLink } from "./public-link";
import type { FaqEntry } from "@/app/config/faq";

export function FaqList({ entries }: { entries: readonly FaqEntry[] }) {
  return (
    <div className="divide-y border-y">
      {entries.map(({ question, answer, link }) => (
        <details key={question} className="group">
          <summary
            className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-md px-2 py-3 text-sm font-semibold hover:text-primary-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary group-open:text-primary-text sm:px-3 [&::-webkit-details-marker]:hidden"
          >
            {question}
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center text-muted-foreground group-open:text-primary-text"
            >
              <Plus className="size-4 group-open:hidden" />
              <Minus className="hidden size-4 group-open:block" />
            </span>
          </summary>
          <div className="px-2 pb-4 text-sm leading-relaxed wrap-anywhere text-muted-foreground sm:px-3">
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
