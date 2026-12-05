import { Bell, CalendarDays, Check, Cloud, ListTodo, NotebookPen, Repeat2, ShoppingBasket, Target } from "lucide-react";
import { ComingSoon, EarlyAccess, sectionWidth } from "@/app/components/home/launch-content";
import { pageMetadata } from "@/app/lib/seo";

const description = "Bring your tasks, notes, schedules, reminders, and personal goals together in one application. The iUseDaily Organizer is coming soon.";
export const metadata = { ...pageMetadata("/organizer", "Personal Life Organizer – Coming Soon", description), robots: { index: false, follow: true } };

const features = [
  [ListTodo, "Tasks and subtasks", "Break larger to-dos into steps and make room for what matters."],
  [NotebookPen, "Notes and checklists", "Keep ideas, plans, and lists ready when you need them."],
  [CalendarDays, "Calendar and scheduling", "See what is coming up and make time for it."],
  [Bell, "Reminders", "Keep important dates and follow-ups in view."],
  [ShoppingBasket, "Shopping lists", "Collect what you need before you head out."],
  [Target, "Goals and habits", "Set goals and track routines over time."],
] as const;

export default function OrganizerPreviewPage() {
  return <div className={`${sectionWidth} space-y-12 py-12 sm:space-y-16 sm:py-16`}>
    <section className="grid min-w-0 items-center gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
      <div className="min-w-0">
        <ComingSoon />
        <h1 className="mt-5 text-4xl font-semibold leading-[1.07] tracking-tight text-balance sm:text-5xl lg:text-6xl">Your life. Better organized.</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Bring your tasks, notes, schedules, reminders, and personal goals together in one beautifully simple application.
        </p>
        <a href="#early-access" className="mt-5 inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:text-blue-300">Learn about early access</a>
      </div>
      <OrganizerShowcase />
    </section>

    <section aria-labelledby="planned-features">
      <h2 id="planned-features" className="text-2xl font-semibold tracking-tight sm:text-3xl">What’s planned</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(([Icon, title, text]) => <li className="rounded-xl border bg-card p-4 sm:p-5" key={title}>
          <Icon aria-hidden="true" className="mb-3 size-5 text-primary dark:text-blue-300" />
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
        </li>)}
      </ul>
    </section>

    <section aria-labelledby="planned-devices" className="rounded-2xl border bg-muted/65 p-5 sm:p-7">
      <Cloud className="mb-3 size-5 text-primary dark:text-blue-300" aria-hidden="true" />
      <h2 id="planned-devices" className="text-2xl font-semibold tracking-tight">Desktop and mobile</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Apps are planned for Windows, macOS, Android, and iOS. Future cross-device synchronization is planned so you can pick up where you left off.</p>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Planned platforms">
        {["Windows", "macOS", "Android", "iOS"].map((platform) => <li key={platform} className="rounded-md border bg-card px-3 py-1.5 text-sm">{platform}</li>)}
      </ul>
    </section>

    <EarlyAccess product="the Personal Life Organizer" />
  </div>;
}

function OrganizerShowcase() {
  return <figure className="min-w-0 rounded-2xl border bg-surface-blue p-3 sm:p-5">
    <div className="grid min-w-0 items-end gap-3 md:grid-cols-[1.5fr_0.8fr]" aria-hidden="true">
      <div className="min-w-0 rounded-xl border bg-card p-3 shadow-sm sm:p-4">
        <div className="flex items-center justify-between gap-2 border-b pb-2">
          <span className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary dark:text-blue-300" /> Today</span>
          <span className="text-xs text-muted-foreground">Daily plan</span>
        </div>
        <div className="mt-3 space-y-2">
          {["Outline the week", "Review project notes", "Pick up groceries"].map((item, index) => <div key={item}
            className="flex min-w-0 items-center gap-2 rounded-md border bg-background px-2 py-2.5 text-sm">
            <span className={`grid size-4 shrink-0 place-items-center rounded-sm border ${index === 0 ? "border-[#2563eb] bg-[#2563eb] text-white" : ""}`}>
              {index === 0 && <Check className="size-3" />}
            </span><span>{item}</span>
          </div>)}
        </div>
      </div>
      <div className="rounded-xl border bg-card p-3 shadow-sm sm:p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><NotebookPen className="size-4 text-primary dark:text-blue-300" /> Notes</p>
        <p className="mt-2 text-sm">Weekend plans</p>
        <p className="mt-1 text-xs text-muted-foreground">Make time for a long walk.</p>
        <p className="mt-3 flex items-center gap-2 border-t pt-2 text-xs text-muted-foreground"><Repeat2 className="size-3.5" /> Weekly planning</p>
      </div>
    </div>
    <figcaption className="mt-3 text-xs text-muted-foreground">Illustrative Organizer preview with sample content.</figcaption>
  </figure>;
}
