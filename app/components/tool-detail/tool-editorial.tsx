import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardList, Info, Workflow } from "lucide-react";
import { sectionWidth } from "@/app/components/home/launch-content";
import { guidePath, guides } from "@/app/config/guides";
import { toolEditorial } from "@/app/config/tool-editorial";
import { tools } from "@/app/config/tools";

export function ToolEditorial({ path }: { path: string }) {
  const content = toolEditorial[path];
  if (!content) throw new Error(`Missing tool editorial for ${path}`);
  const toolCategory = tools.find(({ href }) => href === path)?.category;
  const directGuides = guides.filter(({ tools }) => tools.includes(path));
  const related = (directGuides.length ? directGuides : guides.filter((guide) =>
    guide.tools.some((href) => tools.some((tool) => tool.href === href && tool.category === toolCategory))))
    .filter(({ slug }) => !content.links?.some(({ href }) => href === guidePath(slug)))
    .slice(0, 3);
  const workflow = content.nextTool ? [content.nextTool, ...(content.links ?? [])] : (content.links ?? []);
  const linkGroups = [
    { title: "Continue this workflow", icon: Workflow, links: workflow },
    { title: "Related guides", icon: BookOpen, links: related.map(({ slug, title }) => ({ href: guidePath(slug), label: title })) },
  ].filter(({ links }) => links.length > 0);

  return (
    <section aria-labelledby="tool-example" className={`${sectionWidth} pb-6 sm:pb-8`}>
      <div className="divide-y rounded-2xl border bg-card">
        <div className="min-w-0 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-blue text-primary-text">
              <ClipboardList aria-hidden="true" className="size-4" />
            </span>
            <h2 id="tool-example" className="text-xl font-semibold tracking-tight sm:text-2xl">Worked example</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed wrap-anywhere text-muted-foreground">{content.example}</p>

          {content.comparison && (
            <div className="mt-3 grid min-w-0 gap-2 sm:grid-cols-2">
              {([["Sample input", content.comparison.before], ["Example result", content.comparison.after]] as const).map(([label, snippet]) => (
                <div key={label} className="min-w-0 rounded-xl border bg-muted px-3 py-2.5">
                  <h3 className="border-b pb-2 text-xs font-semibold">{label}</h3>
                  <pre className="mt-2 whitespace-pre-wrap wrap-anywhere text-xs leading-relaxed"><code>{snippet}</code></pre>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1 px-4 py-2.5 text-sm sm:flex-row sm:items-baseline sm:gap-3 sm:px-5">
          <h3 className="flex shrink-0 items-center gap-2 font-semibold">
            <Info aria-hidden="true" className="size-4 text-primary-text" />
            Limitations
          </h3>
          <p className="leading-relaxed wrap-anywhere text-muted-foreground">{content.limitation}</p>
        </div>

        {linkGroups.map(({ title, icon: Icon, links }) => (
          <nav key={title} aria-label={title} className="px-4 py-2 sm:px-5 lg:grid lg:grid-cols-[10.5rem_minmax(0,1fr)] lg:gap-2">
            <h3 className="flex items-center gap-2 pt-1 text-sm font-semibold lg:min-h-9 lg:self-start lg:pt-0">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-primary-text" />
              {title}
            </h3>
            <ul className="mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-2 lg:mt-0">
              {links.map(({ href, label }) => (
                <li key={href} className="min-w-0 max-w-full">
                  <Link
                    href={href}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-md px-2 py-1 text-sm leading-snug font-medium text-primary-text transition-colors hover:bg-surface-blue/50 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:min-h-9"
                  >
                    <span className="wrap-anywhere">{label}</span>
                    <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </section>
  );
}
