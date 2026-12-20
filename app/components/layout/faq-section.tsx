import { CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import type { FaqEntry } from "@/app/config/faq";
import { FaqList } from "./faq-list";

export function FaqSection({
  id,
  entries,
  description,
  className,
  children,
}: {
  id: string;
  entries: readonly FaqEntry[];
  description?: string;
  className?: string;
  children?: ReactNode;
}) {
  if (entries.length === 0) return null;

  return (
    <section aria-labelledby={id} className={className}>
      <header className="mx-auto max-w-xl px-2 text-center">
        <CircleHelp aria-hidden="true" className="mx-auto size-8 text-primary-text" />
        <h2 id={id} className="mt-4 scroll-mt-32 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Frequently asked questions
        </h2>
        {description && (
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="mx-auto mt-5 max-w-3xl sm:mt-7">
        <FaqList entries={entries} />
      </div>
      {children}
    </section>
  );
}
