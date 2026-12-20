import { FaqSection } from "@/app/components/layout/faq-section";
import type { FaqItem } from "./types";

export function ToolFAQ({ faqs }: { faqs: FaqItem[] }) {
  return <FaqSection id="tool-faq" entries={faqs} className="mt-16" />;
}

export default ToolFAQ;
