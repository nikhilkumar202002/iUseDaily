export type ToolSeoDetails = {
  audience?: string;
  features?: readonly string[];
};

export type ToolSeo = ToolSeoDetails & {
  title: string;
  description?: string;
  locale?: "en-IN";
};
