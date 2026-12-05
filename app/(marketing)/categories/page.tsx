import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { sectionWidth } from "@/app/components/home/launch-content";
import { categoryContent } from "@/app/config/category-content";
import { categories } from "@/app/config/tools";
import { pageMetadata } from "@/app/lib/seo";

const description = "Browse iUseDaily tools by task, from editing PDFs and images to calculations and QR codes.";
export const metadata = pageMetadata("/categories", "Tool Categories", description);

export default function CategoriesPage() {
  return (
    <div className={`${sectionWidth} py-10 sm:py-16`}>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Tool categories</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{description}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.filter((category) => category.id !== "all").map(({ id, name, href, icon: Icon }) => (
          <li key={id}>
            <Link href={href} className="block h-full rounded-2xl border bg-card p-5 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
              <Icon aria-hidden="true" className="size-6 text-primary dark:text-blue-300" />
              <span className="mt-4 flex items-center gap-2 text-lg font-semibold">{name}<ArrowRight aria-hidden="true" className="size-4" /></span>
              <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{categoryContent[id].description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
