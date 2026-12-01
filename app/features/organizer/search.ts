import { ListTodo, NotebookPen, type LucideIcon } from "lucide-react";
import type { Task, TaskCategory } from "../../types/organizer";
import { taskMatchesSearch } from "./tasks/task-queries";
import { tools } from "../../config/tools";
import { organizerNavigation, quickActions, settingsLink, toolsLink, type CreateAction } from "../../config/organizer-navigation";

import { displayDate, instant } from "../../lib/organizer/dates";
import { folderPath, noteHref, noteMatches, notePreview, searchWords } from "./notes/note-queries";
import type { NoteData } from "./notes/note-repository";

export type SearchEntry = {
  id: string;
  label: string;
  group: string;
  keywords?: string;
  preview?: string;
  detail?: string;
  icon: LucideIcon;
} & ({ href: string } | { action: CreateAction });

export interface SearchProvider {
  search(query: string): readonly SearchEntry[] | Promise<readonly SearchEntry[]>;
}

export function staticSearchProvider(entries: readonly SearchEntry[]): SearchProvider {
  return {
    search(query) {
      const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
      return entries.filter(({ label, group, keywords }) => {
        const searchable = [label, group, keywords].join(" ").toLowerCase();
        return words.every((word) => searchable.includes(word));
      });
    },
  };
}

export const searchProviders: readonly SearchProvider[] = [
  staticSearchProvider([
    ...quickActions.flatMap((action) => action.available ? [{
      id: action.id,
      label: action.label,
      icon: action.icon,
      action: action.id,
      group: "Quick Create",
      keywords: "new add",
    }] : []),
    ...[...organizerNavigation, settingsLink, toolsLink].map((item) => ({
      ...item, id: item.href, group: "Navigation",
    })),
  ]),
  staticSearchProvider(tools.map((tool) => ({
    id: tool.id,
    label: tool.name,
    group: "Everyday Tools",
    keywords: `${tool.category} ${tool.description}`,
    href: tool.href,
    icon: tool.icon,
  }))),
];

export async function searchOrganizer(query: string, providers = searchProviders) {
  return (await Promise.all(providers.map((provider) => provider.search(query)))).flat();
}

export function taskSearchProvider(tasks: readonly Task[], categories: readonly TaskCategory[]): SearchProvider {
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  return {
    search(query) {
      if (!query.trim()) return [];
      return tasks.filter((task) => taskMatchesSearch(task, names.get(task.categoryId ?? ""), query))
        .slice(0, 25)
        .map((task) => ({
          id: `task-${task.id}`, label: task.title, group: "Tasks", icon: ListTodo,
          href: `/organizer/tasks?task=${encodeURIComponent(task.id)}`,
        }));
    },
  };
}


export function noteSearchProvider(data: NoteData): SearchProvider {
  return {
    search(query) {
      const words = searchWords(query);
      if (!words.length) return [];
      return data.notes.filter((note) => !note.deletedAt && noteMatches(note, data, words))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 25)
        .map((note) => ({
          id: `note-${note.id}`, label: note.title, group: "Notes", icon: NotebookPen,
          href: noteHref(note.id), preview: notePreview(note.plainText, words),
          detail: [folderPath(data.noteFolders, note.folderId) || "Unfiled", displayDate(instant(note.updatedAt))]
            .filter(Boolean).join(" · "),
        }));
    },
  };
}
