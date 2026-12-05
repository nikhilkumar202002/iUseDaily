import { notFound } from "next/navigation";
import { categoryContent } from "@/app/config/category-content";
import { pageMetadata } from "@/app/lib/seo";
import { CategoryPageTemplate, toolCategories } from "./category-page-template";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return toolCategories.map(({ href }) => ({ slug: href.split("/").at(-1)! }));
}

async function resolveCategory(params: Props["params"]) {
  const { slug } = await params;
  const category = toolCategories.find(({ href }) => href === `/categories/${slug}`);
  if (!category) notFound();
  return category;
}

export async function generateMetadata({ params }: Props) {
  const category = await resolveCategory(params);
  const content = categoryContent[category.id];
  return pageMetadata(category.href, content.title, content.description);
}

export default async function CategoryPage({ params }: Props) {
  const category = await resolveCategory(params);
  return <CategoryPageTemplate category={category} />;
}
