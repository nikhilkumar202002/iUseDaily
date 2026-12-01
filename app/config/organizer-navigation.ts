import {
  Bell, CalendarDays, CircleCheck, ClipboardCheck, Compass, FileText, Goal, LayoutDashboard,
  ListTodo, NotebookPen, Plane, Repeat2, Settings, ShoppingBasket, Sparkles, Workflow, Wrench,
  type LucideIcon,
} from "lucide-react";

import { organizerWorkspaceHref } from "./release";

interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const organizerNavigation = [
  { href: organizerWorkspaceHref, label: "Overview", icon: LayoutDashboard },
  { href: "/organizer/tasks", label: "My Tasks", icon: ListTodo },
  { href: "/organizer/notes", label: "Notes", icon: NotebookPen },
  { href: "/organizer/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/organizer/reminders", label: "Reminders", icon: Bell },
  { href: "/organizer/shopping-lists", label: "Shopping Lists", icon: ShoppingBasket },
  { href: "/organizer/goals", label: "Goals", icon: Goal },
  { href: "/organizer/habits", label: "Habits", icon: Repeat2 },
  { href: "/organizer/flows", label: "Daily Flows", icon: Workflow },
] satisfies NavigationItem[];

export const settingsLink = { href: "/organizer/settings", label: "Settings", icon: Settings };
export const toolsLink = { href: "/tools", label: "Everyday Tools", icon: Wrench };
export const assistantItem = { label: "AI Assistant", icon: Sparkles };

export function activeNavigation(pathname: string) {
  return [...organizerNavigation, settingsLink].find(
    ({ href }) => pathname === href || pathname.startsWith(href + "/"),
  );
}

export const quickActions = [
  { id: "task", label: "Create task", icon: CircleCheck, available: true },
  { id: "note", label: "Create note", icon: NotebookPen, available: true },
  { id: "reminder", label: "Create reminder", icon: Bell, available: false },
  { id: "shopping-list", label: "Create shopping list", icon: ShoppingBasket, available: false },
  { id: "event", label: "Create event", icon: CalendarDays, available: false },
] as const;

export type CreateAction = Extract<(typeof quickActions)[number], { available: true }>["id"];

export const dailyFlowTemplates = [
  { title: "Job Application", description: "Track résumés, applications, and follow-ups.", icon: ClipboardCheck },
  { title: "Study Planning", description: "Plan study sessions and assignment deadlines.", icon: NotebookPen },
  { title: "Travel Preparation", description: "Plan bookings, documents, and packing.", icon: Plane },
  { title: "Document Preparation", description: "Gather, review, and submit paperwork.", icon: FileText },
  { title: "Monthly Planning", description: "Review priorities and plan the month ahead.", icon: Compass },
];
