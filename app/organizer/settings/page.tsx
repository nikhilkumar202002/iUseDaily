import { HardDrive } from "lucide-react";
import { PageHeading, Panel } from "../../components/organizer/shared/ui";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeading title="Settings" />
      <Panel title="Storage" icon={HardDrive}>
        <p className="p-5 text-sm text-muted-foreground">This workspace uses guest storage. Account sync is coming soon.</p>
      </Panel>
    </div>
  );
}
