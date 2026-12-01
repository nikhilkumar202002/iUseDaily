import { Suspense } from "react";
import { LoadingPanel, PageHeading } from "../../components/organizer/shared/ui";
import { TasksWorkspace } from "../../features/organizer/tasks/components/tasks-workspace";

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="space-y-6"><PageHeading title="My Tasks" /><LoadingPanel /></div>}>
      <TasksWorkspace />
    </Suspense>
  );
}
