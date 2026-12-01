import { catalogMetadata, ToolStructuredData } from "@/app/lib/seo";

const path = "/tools/other/password-checker";
export const metadata = catalogMetadata(path);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <><ToolStructuredData path={path} />{children}</>;
}
