import { guidePath, guides } from "./guides";
import { publicNavigation } from "./public-navigation";
import { indiaToolsPath, site } from "./site";
import { developerToolkitPath } from "./developer-tools";
import { categories, tools } from "./tools";

export const previewPaths = ["/organizer", "/ai-assistant"];

export const indexableRoutes: { path: string; lastModified?: string }[] = [
  ...publicNavigation.map(({ href }) => ({ path: href })),
  ...site.legal.map(({ href }) => ({ path: href })),
  ...categories.filter(({ id }) => id !== "all").map(({ href }) => ({ path: href })),
  { path: indiaToolsPath },
  { path: developerToolkitPath },
  ...tools.map(({ href }) => ({ path: href })),
  ...guides.map(({ slug, published, updated }) => ({ path: guidePath(slug), lastModified: updated ?? published })),
];
