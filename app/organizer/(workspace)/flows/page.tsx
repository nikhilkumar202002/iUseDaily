import { Workflow } from "lucide-react";
import { DailyFlowTemplates } from "@/app/components/organizer/dashboard/daily-flows";
import { PageHeading, Panel } from "@/app/components/organizer/shared/ui";

export default function DailyFlowsPage() {
  return (
    <div className="space-y-6">
      <PageHeading title="Daily Flows" description="Preview templates for planning projects with several steps." />
      <Panel title="Templates" icon={Workflow} action={<span className="text-xs text-muted-foreground">Coming soon</span>}>
        <DailyFlowTemplates />
      </Panel>
    </div>
  );
}
