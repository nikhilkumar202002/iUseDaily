import { BookOpen, CalendarCheck, FileText, Languages, Lightbulb, ListChecks, NotebookPen } from "lucide-react";
import { ComingSoon, EarlyAccess, sectionWidth } from "@/app/components/home/launch-content";
import { pageMetadata } from "@/app/lib/seo";

const description = "The upcoming iUseDaily AI Assistant is planned to help with writing, translation, document summaries, and everyday planning.";
export const metadata = { ...pageMetadata("/ai-assistant", "AI Assistant – Coming Soon", description), robots: { index: false, follow: true } };

const capabilities = [
  [NotebookPen, "Writing assistance", "Draft, revise, or shorten everyday messages and documents."],
  [Languages, "Translation", "Work with text in another language and review the result."],
  [FileText, "Document summarization", "Pull key points from longer material."],
  [Lightbulb, "Everyday problem solving", "Explore options and work through questions step by step."],
  [CalendarCheck, "Personal planning", "Turn ideas and commitments into a practical plan."],
  [ListChecks, "Productivity assistance", "Group action items and prioritize what needs attention."],
  [BookOpen, "Future Organizer integration", "Bring relevant tasks and notes into your workflow when that integration becomes available."],
] as const;

export default function AssistantPreviewPage() {
  return <div className={`${sectionWidth} space-y-12 py-12 sm:space-y-16 sm:py-16`}>
    <section className="max-w-3xl">
      <ComingSoon />
      <h1 className="mt-5 text-4xl font-semibold leading-[1.07] tracking-tight text-balance sm:text-5xl lg:text-6xl">A smarter way to get things done.</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">AI Assistant is an upcoming iUseDaily product for writing, understanding documents, and planning everyday work.</p>
    </section>
    <section aria-labelledby="planned-ai">
      <h2 id="planned-ai" className="text-2xl font-semibold tracking-tight sm:text-3xl">Planned capabilities</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {capabilities.map(([Icon, title, text]) => <li key={title} className="rounded-xl border bg-card p-4 sm:p-5">
          <Icon aria-hidden="true" className="mb-3 size-5 text-primary dark:text-blue-300" />
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
        </li>)}
      </ul>
    </section>
    <EarlyAccess product="AI Assistant" />
  </div>;
}
