import { dailyFlowTemplates } from "@/app/config/organizer-navigation";

export function DailyFlowTemplates() {
  return (
    <ul className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-5">
      {dailyFlowTemplates.map(({ title, description, icon: Icon }) => (
        <li key={title} className="rounded-lg border p-3">
          <Icon aria-hidden="true" className="size-[18px] text-muted-foreground" />
          <h3 className="mt-2 text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
        </li>
      ))}
    </ul>
  );
}
