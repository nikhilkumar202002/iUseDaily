import Link from "next/link";
import { notFound } from "next/navigation";
import { secondaryLink, sectionWidth } from "@/app/components/home/launch-content";
import { categoryContent } from "@/app/config/category-content";
import { guidePath, guides } from "@/app/config/guides";
import { categories, tools } from "@/app/config/tools";
import { BreadcrumbStructuredData, pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const toolCategories = categories.filter((category) => category.id !== "all");

export function generateStaticParams() {
  return toolCategories.map(({ href }) => ({ slug: href.split("/").at(-1)! }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const category = toolCategories.find(({ href }) => href === `/categories/${slug}`);
  if (!category) notFound();
  return pageMetadata(category.href, category.name, categoryContent[category.id].description);
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = toolCategories.find(({ href }) => href === `/categories/${slug}`);
  if (!category) notFound();

  const content = categoryContent[category.id];
  const directory = tools.filter(({ category: id }) => id === category.id);
  const categoryGuides = guides.filter(({ tools }) => tools.some((href) => directory.some((tool) => tool.href === href))).slice(0, 3);

  return (
    <div className={`${sectionWidth} space-y-8 py-10 sm:space-y-10 sm:py-16`}>
      <ToolCollectionStructuredData page={category} description={content.description} items={directory} />
      <BreadcrumbStructuredData items={[{ name: "Categories", href: "/categories" }, category]} />
      <header>
        <nav aria-label="Breadcrumb"><Link href="/categories" className={secondaryLink}>All categories</Link></nav>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{category.name}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{content.description}</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {directory.map(({ name, description, href, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex h-full items-start gap-3 rounded-xl border bg-card p-4 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
              <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary dark:text-blue-300" />
              <span><span className="block font-semibold">{name}</span><span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border bg-muted p-5">
          <h2 className="text-xl font-semibold">A practical workflow</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">{content.example}</p>
        </section>
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-xl font-semibold">{content.question}</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">{content.answer}</p>
        </section>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <section>
          <h2 className="text-xl font-semibold">Related guides</h2>
          <ul>{categoryGuides.map(({ title, slug }) => <li key={slug}><Link href={guidePath(slug)} className={secondaryLink}>{title}</Link></li>)}</ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold">Other tool categories</h2>
          <ul className="flex flex-wrap gap-x-4">{toolCategories.filter(({ id }) => id !== category.id).map(({ name, href }) => <li key={href}><Link href={href} className={secondaryLink}>{name}</Link></li>)}</ul>
        </section>
      </div>
    </div>
  );
}
