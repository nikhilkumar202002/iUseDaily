import type { LucideIcon } from "lucide-react";
import { EmptyState, PageHeading, panelClass } from "./ui";

export function ComingSoonPage({ title, description, icon }: { title: string; description: string; icon: LucideIcon }) {
  return (
    <div className="space-y-6">
      <PageHeading title={title} />
      <section className={panelClass} aria-label="Availability">
        <EmptyState title="Coming soon" description={description} icon={icon} />
      </section>
    </div>
  );
}
