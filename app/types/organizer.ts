// Timestamp strings are ISO instants. Date-only fields use local YYYY-MM-DD.
interface OrganizerEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const taskPriorities = ["low", "medium", "high"] as const;
export type TaskPriority = (typeof taskPriorities)[number];

export interface Task extends OrganizerEntity {
  title: string;
  priority: TaskPriority;
  status: "pending" | "completed";
  dueDate?: string;
  completedAt?: string;
}

export interface Note extends OrganizerEntity {
  title: string;
  body: string;
}

export interface CalendarEvent extends OrganizerEntity {
  title: string;
  description?: string;
  startsAt: string;
  endsAt?: string;
  status: "scheduled" | "cancelled";
}

export interface Reminder extends OrganizerEntity {
  title: string;
  remindAt: string;
  status: "pending" | "dismissed" | "completed";
  completedAt?: string;
}

export interface ShoppingList extends OrganizerEntity {
  title: string;
  status: "active" | "archived";
}

export interface ShoppingListItem extends OrganizerEntity {
  listId: string;
  title: string;
  quantity?: string;
  checkedAt?: string;
}

export interface Goal extends OrganizerEntity {
  title: string;
  description?: string;
  dueDate?: string;
  status: "active" | "completed" | "archived";
  completedAt?: string;
}

export interface Habit extends OrganizerEntity {
  title: string;
  frequency: "daily" | "weekly";
  status: "active" | "archived";
}

export interface HabitLog extends OrganizerEntity {
  habitId: string;
  date: string;
  completedAt: string;
}

export interface DailyFlow extends OrganizerEntity {
  title: string;
  description?: string;
  status: "draft" | "active" | "completed";
  completedAt?: string;
}

export interface OrganizerEntities {
  tasks: Task;
  notes: Note;
  events: CalendarEvent;
  reminders: Reminder;
  shoppingLists: ShoppingList;
  shoppingListItems: ShoppingListItem;
  goals: Goal;
  habits: Habit;
  habitLogs: HabitLog;
  dailyFlows: DailyFlow;
}
