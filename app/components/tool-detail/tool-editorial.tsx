import Link from "next/link";
import { secondaryLink } from "@/app/components/home/launch-content";
import { guidePath, guides } from "@/app/config/guides";
import { toolEditorial } from "@/app/config/tool-editorial";
import { tools } from "@/app/config/tools";

export function ToolEditorial({ path }: { path: string }) {
  const content = toolEditorial[path];
  if (!content) throw new Error(`Missing tool editorial for ${path}`);
  const toolCategory = tools.find(({ href }) => href === path)?.category;
  const directGuides = guides.filter(({ tools }) => tools.includes(path));
  const related = directGuides.length ? directGuides : guides.filter((guide) =>
    guide.tools.some((href) => tools.some((tool) => tool.href === href && tool.category === toolCategory)));

  return (
    <section aria-labelledby="tool-example" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
      <div className="rounded-2xl border bg-muted p-5 sm:p-6">
        <h2 id="tool-example" className="text-2xl font-semibold tracking-tight">Worked example</h2>
        <p className="mt-2 max-w-3xl leading-relaxed wrap-anywhere text-muted-foreground">{content.example}</p>
        <h3 className="mt-5 font-semibold">Limitations to keep in mind</h3>
        <p className="mt-1 max-w-3xl leading-relaxed text-muted-foreground">{content.limitation}</p>
        {content.nextTool && (
          <p className="mt-3"><Link className={secondaryLink} href={content.nextTool.href}>{content.nextTool.label}</Link></p>
        )}
        {related.length > 0 && <div className="mt-5">
          <h3 className="font-semibold">Related guides</h3>
          <ul>{related.slice(0, 3).map(({ slug, title }) => <li key={slug}><Link className={secondaryLink} href={guidePath(slug)}>{title}</Link></li>)}</ul>
        </div>}
      </div>
    </section>
  );
}
