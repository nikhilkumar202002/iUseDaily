import { ChevronDown, Minus, Plus } from "lucide-react";
import { PublicLink } from "./public-link";
import type { FaqEntry } from "@/app/config/faq";

export function FaqList({
  entries,
  openFirst = false,
  variant = "list",
}: {
  entries: readonly FaqEntry[];
  openFirst?: boolean;
  variant?: "list" | "plain";
}) {
  const plain = variant === "plain";

  return (
    <div
      className={
        plain
          ? "divide-y border-y"
          : "divide-y rounded-2xl border bg-card"
      }
    >
      {entries.map(({ question, answer, link }, index) => (
        <details
          key={question}
          open={openFirst && index === 0 ? true : undefined}
          className={plain ? "group" : "group px-4 sm:px-5"}
        >
          <summary
            className={`flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden ${plain ? "min-h-14 rounded-md px-2 py-3 hover:text-primary-text focus-visible:-outline-offset-2 group-open:text-primary-text sm:px-3" : "min-h-12 rounded-md py-3.5 focus-visible:outline-offset-2"}`}
          >
            {question}
            {plain ? (
              <span
                aria-hidden="true"
                className="grid size-6 shrink-0 place-items-center text-muted-foreground group-open:text-primary-text"
              >
                <Plus className="size-4 group-open:hidden" />
                <Minus className="hidden size-4 group-open:block" />
              </span>
            ) : (
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
              />
            )}
          </summary>
          <div
            className={`pb-4 text-sm leading-relaxed wrap-anywhere text-muted-foreground ${plain ? "px-2 sm:px-3" : ""}`}
          >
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
