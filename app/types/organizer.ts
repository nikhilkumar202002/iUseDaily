// Timestamp strings are ISO instants. Date-only fields use local YYYY-MM-DD.
interface OrganizerEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const taskStatuses = ["todo", "in_progress", "completed", "cancelled"] as const;
export const taskPriorities = ["none", "low", "medium", "high", "urgent"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export type TaskPriority = (typeof taskPriorities)[number];
export const recurrenceFrequencies = ["daily", "weekly", "monthly", "yearly"] as const;

export interface TaskRecurrence {
  frequency: (typeof recurrenceFrequencies)[number];
  interval: number;
  weekdays?: number[];
  endDate?: string;
  maxOccurrences?: number;
}

export interface Task extends OrganizerEntity {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  categoryId?: string;
  tags: string[];
  startDate?: string;
  dueDate?: string;
  dueTime?: string;
  estimatedMinutes?: number;
  completedAt?: string;
  recurrence?: TaskRecurrence;
  occurrence?: {
    anchorDate: string;
    number: number;
    previousTaskId?: string;
    nextTaskId?: string;
  };
  sortOrder: number;
}

export interface Subtask extends OrganizerEntity {
  taskId: string;
  title: string;
  completed: boolean;
  sortOrder: number;
}

export interface TaskCategory extends OrganizerEntity {
  name: string;
  color: string;
  icon?: string;
}

export interface NoteMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface NoteNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: NoteNode[];
  marks?: NoteMark[];
  text?: string;
}

export interface NoteDocument extends NoteNode {
  type: "doc";
  content: NoteNode[];
}

export interface Note extends OrganizerEntity {
  title: string;
  content: NoteDocument;
  plainText: string;
  folderId?: string;
  tags: string[]; // Stable NoteTag IDs.
  color?: string;
  isPinned: boolean;
  isArchived: boolean;
  deletedAt?: string;
  revision: number;
}

export interface NoteFolder extends OrganizerEntity {
  name: string;
  parentId?: string;
  color?: string;
  sortOrder: number;
}

export interface NoteTag extends OrganizerEntity {
  name: string;
  color?: string;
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
  subtasks: Subtask;
  taskCategories: TaskCategory;
  notes: Note;
  noteFolders: NoteFolder;
  noteTags: NoteTag;
  events: CalendarEvent;
  reminders: Reminder;
  shoppingLists: ShoppingList;
  shoppingListItems: ShoppingListItem;
  goals: Goal;
  habits: Habit;
  habitLogs: HabitLog;
  dailyFlows: DailyFlow;
}
