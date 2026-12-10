import { FaqList } from "@/app/components/layout/faq-list";
import type { FaqItem } from "./types";

export function ToolFAQ({ faqs }: { faqs: FaqItem[] }) {
  if (faqs.length === 0) return null;

  return (
    <section aria-labelledby="tool-faq" className="mt-16 space-y-6">
      <h2 id="tool-faq" className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        Frequently asked questions
      </h2>
      <FaqList entries={faqs} openFirst />
    </section>
  );
}

export default ToolFAQ;
