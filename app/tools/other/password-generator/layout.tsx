import { ToolEditorial } from "@/app/components/tool-detail/tool-editorial";
import { catalogMetadata, ToolStructuredData } from "@/app/lib/seo";

const path = "/tools/other/password-generator";
export const metadata = catalogMetadata(path);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <><ToolStructuredData path={path} />{children}<ToolEditorial path={path} /></>;
}
