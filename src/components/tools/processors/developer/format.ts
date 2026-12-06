/** Code formatting jobs. Libraries are imported per language on demand. */

export type FormatLanguage = "html" | "css" | "javascript" | "typescript" | "sql" | "xml";
export type SqlDialect = "sql" | "mysql" | "postgresql" | "sqlite" | "transactsql";

export type FormatJob = {
  language: FormatLanguage;
  code: string;
  mode: "format" | "minify";
  indent: number | "tab";
  printWidth?: number;
  /** JS/TS */
  semicolons?: boolean;
  singleQuote?: boolean;
  /** SQL */
  dialect?: SqlDialect;
  keywordCase?: "preserve" | "upper" | "lower";
};

export const formatLimits = { characters: 2 * 1024 * 1024, timeoutMs: 15_000 };

/** Conservative CSS minifier: removes comments and collapsible whitespace only. */
export function minifyCss(css: string) {
  // Split into code and string literals so strings are never altered.
  const parts: { string: boolean; text: string }[] = [];
  let code = "";
  let i = 0;
  const flush = () => { if (code) parts.push({ string: false, text: code }); code = ""; };
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c) j += css[j] === "\\" ? 2 : 1;
      if (j >= css.length) throw new Error("Unclosed string in CSS.");
      flush();
      parts.push({ string: true, text: css.slice(i, j + 1) });
      i = j + 1;
    } else if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      if (end < 0) throw new Error("Unclosed /* comment.");
      i = end + 2;
      // Keep a separator so tokens on both sides do not merge.
      code += " ";
    } else if (/\s/.test(c)) {
      while (i < css.length && /\s/.test(css[i])) i++;
      code += " ";
    } else {
      code += c;
      i++;
    }
  }
  flush();
  // Spaces around these punctuation marks are never significant in CSS.
  const out = parts.map((part) => part.string ? part.text : part.text.replace(/ *([{};,>]) */g, "$1")).join("");
  return out.replace(/;}/g, "}").trim();
}

export async function runFormat(job: FormatJob): Promise<string> {
  if (job.code.length > formatLimits.characters) throw new Error("Input is limited to 2 MB.");
  if (!job.code.trim()) throw new Error("Enter some code to format.");
  const useTabs = job.indent === "tab";
  const width = useTabs ? 2 : (job.indent as number);
  if (job.language === "xml") {
    const { formatXml, minifyXml } = await import("./xml");
    return job.mode === "minify" ? minifyXml(job.code) : formatXml(job.code, useTabs ? "\t" : width);
  }
  if (job.language === "sql") {
    const { format } = await import("sql-formatter");
    return format(job.code, {
      language: job.dialect ?? "sql",
      tabWidth: width,
      useTabs,
      keywordCase: job.keywordCase ?? "upper",
      linesBetweenQueries: 1,
    }) + "\n";
  }
  if (job.language === "css" && job.mode === "minify") return minifyCss(job.code);
  if (job.mode === "minify") throw new Error("Minification is not available for this language.");
  const prettier = await import("prettier/standalone");
  const common = { tabWidth: width, useTabs, printWidth: job.printWidth ?? 80 };
  if (job.language === "css") {
    const postcss = await import("prettier/plugins/postcss");
    return prettier.format(job.code, { ...common, parser: "css", plugins: [postcss] });
  }
  const [babel, estree] = await Promise.all([import("prettier/plugins/babel"), import("prettier/plugins/estree")]);
  if (job.language === "html") {
    const [html, postcss] = await Promise.all([import("prettier/plugins/html"), import("prettier/plugins/postcss")]);
    return prettier.format(job.code, { ...common, parser: "html", htmlWhitespaceSensitivity: "css", plugins: [html, postcss, babel, estree] });
  }
  const plugins: unknown[] = [babel, estree];
  if (job.language === "typescript") plugins.push(await import("prettier/plugins/typescript"));
  return prettier.format(job.code, {
    ...common,
    parser: job.language === "typescript" ? "typescript" : "babel",
    semi: job.semicolons ?? true,
    singleQuote: job.singleQuote ?? false,
    plugins: plugins as never,
  });
}

/** Turns library errors into a short message with the location when known. */
export function formatErrorMessage(error: unknown) {
  const err = error as { message?: string; loc?: { start?: { line: number; column: number } } };
  const message = (err?.message ?? "The code could not be formatted.").split("\n")[0].replace(/\s*\(\d+:\d+\)$/, "");
  const loc = err?.loc?.start;
  return loc ? `${message} (line ${loc.line}, column ${loc.column})` : message;
}
