import Link from "next/link";
import { DeveloperToolkit } from "@/app/components/tools/developer/toolkit-workspace";
import { developerGroups, developerPath, developerToolkitPath, developerTools } from "@/app/config/developer-tools";
import { BreadcrumbStructuredData, pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";

const page = { name: "Developer Toolkit", href: developerToolkitPath };
const description = "Format JSON, decode JWTs, test regex, convert timestamps, compare API responses and more. 28 free developer tools that run in your browser without uploading your code.";

export const metadata = pageMetadata(page.href, "Free Online Developer Tools & Coding Utilities", description);

export default function DeveloperToolkitPage() {
  const items = developerTools.map(({ name, slug }) => ({ name, href: developerPath(slug) }));
  return (
    <>
      <ToolCollectionStructuredData page={page} description={description} items={items} />
      <BreadcrumbStructuredData items={[{ name: "Tools", href: "/tools" }, { name: "Developer Tools", href: "/categories/developer" }, page]} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted-foreground sm:text-sm">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/tools" className="hover:text-foreground">Tools</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/categories/developer" className="hover:text-foreground">Developer Tools</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">Developer Toolkit</li>
          </ol>
        </nav>
        <header className="mb-6 max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Developer Toolkit</h1>
          <p className="mt-2 text-muted-foreground">{description}</p>
        </header>
        <DeveloperToolkit />

        <section aria-labelledby="all-developer-tools" className="mt-16 border-t border-border pt-10">
          <h2 id="all-developer-tools" className="text-xl font-semibold">All developer tools</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Each tool also has its own page with instructions, examples and answers to common questions. Inputs stay in your browser:
            they are not uploaded, saved or added to the page address. Only your favourites, recent tool names and editor settings are remembered on this device.
          </p>
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {developerGroups.map((group) => (
              <div key={group}>
                <h3 className="text-sm font-semibold">{group}</h3>
                <ul className="mt-2 grid gap-2">
                  {developerTools.filter((tool) => tool.group === group).map((tool) => (
                    <li key={tool.id}>
                      <Link href={developerPath(tool.slug)} prefetch={false} className="text-sm font-medium text-primary hover:underline">{tool.name}</Link>
                      <p className="text-xs text-muted-foreground">{tool.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
