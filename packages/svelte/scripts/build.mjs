import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";

const pkgRoot = path.resolve(import.meta.dirname, "..");
const dist = path.join(pkgRoot, "dist");
const coreStyles = path.resolve(pkgRoot, "../core/src/styles.css");

execFileSync("pnpm", ["exec", "svelte-package", "-i", "src/lib", "-o", "dist"], {
  cwd: pkgRoot,
  stdio: "inherit",
});

// Node ESM resolution looks for .d.svelte.ts when importing a .svelte file.
for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".svelte.d.ts")) continue;

  const source = path.join(entry.parentPath, entry.name);
  const target = path.join(entry.parentPath, `${entry.name.slice(0, -".svelte.d.ts".length)}.d.svelte.ts`);
  if (!existsSync(target)) copyFileSync(source, target);
}

copyFileSync(coreStyles, path.join(dist, "styles.css"));
