import type { LucideIcon } from "lucide-react";
import { tools } from "../../config/tools";
import { organizerNavigation, quickActions, settingsLink, toolsLink, type CreateAction } from "../../config/organizer-navigation";

export type SearchEntry = {
  id: string;
  label: string;
  group: string;
  keywords?: string;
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
