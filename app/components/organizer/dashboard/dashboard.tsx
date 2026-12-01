"use client";

import {
  Bell, CalendarDays, CircleCheck, ClipboardList, Clock3, ListTodo, NotebookPen, Workflow, type LucideIcon,
} from "lucide-react";
import { getDashboardData } from "@/app/features/organizer/dashboard-data";
import { useOrganizer } from "@/app/features/organizer/organizer-provider";
import { displayDate, greetingFor, localDateKey } from "@/app/lib/organizer/dates";
import { cn } from "@/lib/utils";
import { CreateButton, QuickActionList } from "../shared/quick-create";
import { NoteList, TaskList } from "../shared/record-lists";
import { StorageError } from "../shared/storage-error";
import { EmptyState, LoadingPanel, PageHeading, Panel, PanelLink, panelClass } from "../shared/ui";
import { DailyFlowTemplates } from "./daily-flows";

const summaryCards = [
  { key: "pendingTasks", label: "Pending tasks", icon: ListTodo },
  { key: "overdueTasks", label: "Overdue tasks", icon: Clock3 },
  { key: "completedToday", label: "Completed today", icon: CircleCheck },
  { key: "upcomingReminders", label: "Upcoming reminders", icon: Bell },
  { key: "eventsToday", label: "Today’s events", icon: CalendarDays },
] as const;

type DashboardData = ReturnType<typeof getDashboardData>;

function SummaryCard({ label, count, icon: Icon }: { label: string; count?: number; icon: LucideIcon }) {
  return (
    <div className={cn(panelClass, "flex flex-col gap-3 p-3 sm:p-4")}>
      <span className="grid size-9 place-items-center rounded-lg bg-surface-blue text-primary dark:text-blue-300">
        <Icon aria-hidden="true" className="size-[18px]" />
      </span>
      <div>
        <dt className="text-sm text-muted-foreground">{label}</dt>
        {count === undefined ? (
          <dd className="mt-1"><span aria-hidden="true" className="block h-7 w-10 rounded border bg-muted motion-safe:animate-pulse" /></dd>
        ) : <dd className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums">{count}</dd>}
      </div>
    </div>
  );
}

export function OrganizerDashboard() {
  const { state, now } = useOrganizer();
  const dashboard = state.status === "ready" && now ? getDashboardData(state.records, now) : undefined;

  return (
    <div className="space-y-6 sm:space-y-7">
      <div>
        {now && (
          <time dateTime={localDateKey(now)} className="mb-2 block text-sm font-medium text-muted-foreground">
            {displayDate(now, { dateStyle: "full" })}
          </time>
        )}
        <PageHeading title={now ? `${greetingFor(now)}!` : "Welcome!"} description="Here’s what’s on your agenda today." />
      </div>

      {state.status !== "error" && (
        <section aria-labelledby="summary-title" aria-busy={!dashboard}>
          <h2 id="summary-title" className="mb-3 text-base font-semibold">Today’s overview</h2>
          <dl className="grid grid-cols-2 gap-2.5 xl:grid-cols-5 xl:gap-3">
            {summaryCards.map(({ key, label, icon }) => <SummaryCard key={key} label={label} icon={icon} count={dashboard?.counts[key]} />)}
          </dl>
        </section>
      )}

      <section aria-labelledby="quick-create-title">
        <h2 id="quick-create-title" className="mb-3 text-base font-semibold">Quick Create</h2>
        <QuickActionList />
      </section>

      {state.status === "error" ? <StorageError message={state.message} /> : dashboard ? (
        <DashboardPanels dashboard={dashboard} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2"><LoadingPanel /><LoadingPanel /></div>
      )}

      <Panel title="Daily Flows" icon={Workflow} action={<span className="text-xs font-medium text-muted-foreground">Coming soon</span>}>
        <DailyFlowTemplates />
      </Panel>
    </div>
  );
}

function DashboardPanels({ dashboard }: { dashboard: DashboardData }) {
  const { todaysTasks, upcomingTasks, completionProgress, schedule, recentNotes, pinnedNotes, reminders } = dashboard;
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Panel title="Today’s Tasks" icon={ClipboardList} action={<PanelLink href="/organizer/tasks">View all tasks</PanelLink>}>
        {todaysTasks.length ? <TaskList tasks={todaysTasks} /> : (
          <EmptyState icon={ListTodo} title="No tasks for today" description="Add a task with today’s due date to see it here." action={<CreateButton action="task" subtle />} />
        )}
      </Panel>

      <Panel title="Task Progress" icon={CircleCheck} action={<PanelLink href="/organizer/tasks?view=completed">Completed tasks</PanelLink>}>
        <div className="space-y-2 px-4 py-4 sm:px-5">
          <p className="text-sm font-medium">{completionProgress.completed} of {completionProgress.total} tasks completed</p>
          <progress aria-label="Task completion progress" value={completionProgress.completed} max={completionProgress.total || 1}
            className="block h-2 w-full accent-[#2563eb]" />
        </div>
      </Panel>

      <Panel title="Upcoming Tasks" icon={ListTodo} action={<PanelLink href="/organizer/tasks?view=upcoming">View upcoming</PanelLink>}>
        {upcomingTasks.length ? <TaskList tasks={upcomingTasks} /> : (
          <EmptyState icon={ListTodo} title="No upcoming tasks" description="Tasks due after today will appear here." />
        )}
      </Panel>

      <Panel title="Upcoming Schedule" icon={CalendarDays} action={<PanelLink href="/organizer/calendar">Calendar</PanelLink>}>
        {schedule.length ? (
          <div className="divide-y">
            {schedule.map((group) => (
              <div key={localDateKey(group[0].date)} className="space-y-2 px-4 py-3 sm:px-5">
                <h3 className="text-sm font-semibold">{displayDate(group[0].date, { dateStyle: "full" })}</h3>
                <ul className="space-y-2">
                  {group.map(({ event, date }) => (
                    <li key={event.id} className="flex items-start gap-3 text-sm">
                      <time dateTime={date.toISOString()} className="shrink-0 text-muted-foreground">{displayDate(date, { timeStyle: "short" })}</time>
                      <span className="min-w-0 break-words">{event.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={CalendarDays} title="No upcoming events" description="Event creation is coming soon." />
        )}
      </Panel>

      {pinnedNotes.length > 0 && <Panel title="Pinned Notes" icon={NotebookPen} action={<PanelLink href="/organizer/notes?view=pinned">View pinned</PanelLink>}>
        <NoteList notes={pinnedNotes} />
      </Panel>}

      <Panel title="Recent Notes" icon={NotebookPen} action={<PanelLink href="/organizer/notes">View all notes</PanelLink>}>
        {recentNotes.length ? (
          <>
            <NoteList notes={recentNotes} />
            <div className="border-t px-3"><CreateButton action="note" subtle /></div>
          </>
        ) : (
          <EmptyState icon={NotebookPen} title="No notes yet" description="Jot down an idea or something you want to remember." action={<CreateButton action="note" subtle />} />
        )}
      </Panel>

      <Panel title="Reminders" icon={Bell} action={<PanelLink href="/organizer/reminders">View reminders</PanelLink>}>
        {reminders.length ? (
          <ul className="divide-y">
            {reminders.map(({ reminder, date }) => (
              <li key={reminder.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium">{reminder.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <time dateTime={date.toISOString()}>{displayDate(date, { dateStyle: "medium", timeStyle: "short" })}</time>
                    {" · "}<span className="capitalize">{reminder.status}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Bell} title="No upcoming reminders" description="Reminder creation is coming soon." />
        )}
      </Panel>
    </div>
  );
}
