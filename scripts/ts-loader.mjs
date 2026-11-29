import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") || specifier.startsWith("/")) {
    let resolvedPath = specifier;
    if (specifier.startsWith(".")) {
      const parentDir = context.parentURL ? path.dirname(fileURLToPath(context.parentURL)) : process.cwd();
      resolvedPath = path.resolve(parentDir, specifier);
    }
    if (fs.existsSync(resolvedPath + ".ts")) {
      return nextResolve(pathToFileURL(resolvedPath + ".ts").href, context);
    }
    if (fs.existsSync(path.join(resolvedPath, "index.ts"))) {
      return nextResolve(pathToFileURL(path.join(resolvedPath, "index.ts")).href, context);
    }
  }
  return nextResolve(specifier, context);
}
