import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { sectionWidth } from "@/app/components/home/launch-content";
import { categoryContent } from "@/app/config/category-content";
import { categories } from "@/app/config/tools";
import { pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";

const description = "Browse free online tools by category: PDF, image, text, calculators, data cleaning, business documents, developer utilities and everyday tools.";
export const metadata = pageMetadata("/categories", "Tool Categories – PDF, Image, Developer & More", description);

const categoryLinks = categories.filter((category) => category.id !== "all");

export default function CategoriesPage() {
  return (
    <div className={`${sectionWidth} py-10 sm:py-16`}>
      <ToolCollectionStructuredData page={{ name: "Tool categories", href: "/categories" }} description={description} items={categoryLinks} />
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Tool categories</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">{description}</p>
      </header>
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {categoryLinks.map(({ id, name, href, icon: Icon }) => (
          <li key={id}>
            <Link href={href} className="block h-full rounded-2xl border bg-card p-3 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary sm:p-5">
              <Icon aria-hidden="true" className="size-6 text-primary dark:text-blue-300" />
              <span className="mt-4 flex items-center gap-2 text-sm font-semibold sm:text-lg">{name}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></span>
              <span className="mt-2 block text-xs leading-relaxed text-muted-foreground sm:text-sm">{categoryContent[id].description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
