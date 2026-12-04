import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "build");
const nextBuild = join(root, ".next");
const buildOnly = new Set(["cache", "dev", "diagnostics", "trace", "trace-build", "types"]);
const runtimeFiles = ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "next.config.ts", "public"];

await mkdir(output, { recursive: true });
const staging = await mkdtemp(join(output, "apache-package-"));
try {
  const bundle = join(staging, "iusedaily-apache");
  const backend = join(bundle, "backend");
  const apache = join(bundle, "apache");
  await mkdir(backend, { recursive: true });
  await mkdir(apache);

  await cp(nextBuild, join(backend, ".next"), {
    recursive: true,
    filter: (source) => !buildOnly.has(relative(nextBuild, source).split(/[\\/]/)[0]),
  });
  for (const file of runtimeFiles) {
    await cp(join(root, file), join(backend, file), { recursive: true });
  }
  await cp(join(root, "deploy/apache/.htaccess"), join(apache, ".htaccess"));
  await cp(join(root, "deploy/apache/DEPLOY.md"), join(bundle, "DEPLOY.md"));

  const archive = join(staging, "iusedaily-apache.tar.gz");
  const result = spawnSync("tar", ["-czf", archive, "-C", staging, "iusedaily-apache"], {
    stdio: "inherit",
    env: { ...process.env, COPYFILE_DISABLE: "1" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Could not create the Apache deployment archive.");

  const target = join(output, "iusedaily-apache.tar.gz");
  await rename(archive, target);
  console.log(`Apache deployment bundle: ${relative(root, target)}`);
} finally {
  await rm(staging, { recursive: true, force: true });
}
