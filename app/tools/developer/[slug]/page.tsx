import { notFound } from "next/navigation";
import { ToolEditorial } from "@/app/components/tool-detail/tool-editorial";
import { DeveloperToolPage } from "@/app/components/tools/developer/developer-tool-page";
import { developerPath, developerToolBySlug, developerTools } from "@/app/config/developer-tools";
import { catalogMetadata, ToolStructuredData } from "@/app/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return developerTools.map(({ slug }) => ({ slug }));
}

async function resolveTool(params: Props["params"]) {
  const { slug } = await params;
  const tool = developerToolBySlug(slug);
  if (!tool) notFound();
  return tool;
}

export async function generateMetadata({ params }: Props) {
  const tool = await resolveTool(params);
  return catalogMetadata(developerPath(tool.slug));
}

export default async function DeveloperToolRoute({ params }: Props) {
  const tool = await resolveTool(params);
  const path = developerPath(tool.slug);
  return (
    <>
      <ToolStructuredData path={path} />
      <DeveloperToolPage id={tool.id} />
      <ToolEditorial path={path} />
    </>
  );
}
