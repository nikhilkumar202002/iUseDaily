import { spawnSync } from "node:child_process";
import { access, appendFile, cp, mkdir, mkdtemp, readFile, rename, rm, symlink } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

import { prepareBackgroundRuntime } from "./prepare-background-runtime.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const target = process.argv[2] ?? "apache";
const requireAnalytics = process.argv.includes("--require-analytics");
if (target !== "apache" && target !== "cloudflare") {
  throw new Error(`Unknown static export target: ${target}`);
}
const staging = await mkdtemp(join(tmpdir(), "iusedaily-static-"));
const sources = [
  "app", "lib", "public", "src",
  "next.config.ts", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "tsconfig.json",
];
const envFiles = [".env", ".env.local", ".env.production", ".env.production.local"];
const generatedRuntime = join(root, "public", "background-remover", "runtime");
const workspaceRoutes = join(root, "app", "organizer", "(workspace)");

try {
  // The static build exposes only public routes and does not use the Node.js proxy.
  for (const source of sources) {
    await cp(join(root, source), join(staging, source), {
      recursive: true,
      filter: (path) => path !== workspaceRoutes && path !== generatedRuntime && basename(path) !== ".DS_Store",
    });
  }
  await prepareBackgroundRuntime(staging);
  for (const file of envFiles) {
    try {
      await cp(join(root, file), join(staging, file));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  // Next treats generated metadata as route handlers and requires this for export.
  for (const file of ["robots.ts", "sitemap.ts"]) {
    await appendFile(join(staging, "app", file), '\nexport const dynamic = "force-static";\n');
  }
  await symlink(join(root, "node_modules"), join(staging, "node_modules"), "dir");

  const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build", "--webpack"], {
    cwd: staging,
    env: { ...process.env, IUSEDAILY_STATIC_EXPORT: "true", IUSEDAILY_STATIC_TARGET: target },
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Next.js static export did not complete.");

  const exported = join(staging, "out");
  await access(join(exported, "index.html"));
  await access(join(exported, "404.html"));
  if (target === "cloudflare" || requireAnalytics) {
    const home = await readFile(join(exported, "index.html"), "utf8");
    const mode = /<html\b[^>]*\sdata-analytics-mode="(paused|consent-gated)"/.exec(home)?.[1];
    if (!mode) throw new Error("The static export is missing its analytics mode.");
    console.log(`Analytics in the static export: ${mode}.`);
    if (requireAnalytics && mode !== "consent-gated") {
      throw new Error("Analytics is paused in this export. Set IUSEDAILY_GTM_MEASUREMENT_READY=true at build time, or remove the pause override for a Cloudflare build.");
    }
  }
  if (target === "apache") {
    await cp(join(root, "deploy", "static", ".htaccess"), join(exported, ".htaccess"));
  }

  const buildDirectory = join(root, "build");
  await mkdir(buildDirectory, { recursive: true });
  const publish = await mkdtemp(join(buildDirectory, "static-export-"));
  try {
    const nextOutput = join(publish, "out");
    await cp(exported, nextOutput, { recursive: true, filter: (path) => basename(path) !== ".DS_Store" });
    const output = join(root, "out");
    await rm(output, { recursive: true, force: true });
    await rename(nextOutput, output);
  } finally {
    await rm(publish, { recursive: true, force: true });
  }
  console.log(target === "apache"
    ? "Static Apache build: out/ (includes .htaccess)"
    : "Cloudflare Workers and Pages build: out/");
} finally {
  await rm(staging, { recursive: true, force: true });
}
