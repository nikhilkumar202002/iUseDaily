import type { LucideIcon } from "lucide-react";
import { EmptyState, PageHeading, Panel } from "./ui";

export function ComingSoonPage({ title, description, icon }: { title: string; description: string; icon: LucideIcon }) {
  return (
    <div className="space-y-6">
      <PageHeading title={title} />
      <Panel title={title} icon={icon}>
        <EmptyState title="Coming soon" description={description} icon={icon} />
      </Panel>
    </div>
  );
}
