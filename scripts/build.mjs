import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");

execFileSync("pnpm", ["exec", "svelte-package", "-i", "src/lib", "-o", "dist"], {
  cwd: root,
  stdio: "inherit",
});

// Node ESM resolution looks for .d.svelte.ts when importing a .svelte file.
for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".svelte.d.ts")) continue;

  const source = path.join(entry.parentPath, entry.name);
  const target = path.join(entry.parentPath, `${entry.name.slice(0, -".svelte.d.ts".length)}.d.svelte.ts`);
  if (!existsSync(target)) copyFileSync(source, target);
}

// Masonry's generated declaration imports this stylesheet for its side effects.
const stylesheetTypes = path.join(dist, "styles", "masonry.d.css.ts");
if (!existsSync(stylesheetTypes)) writeFileSync(stylesheetTypes, "export {};\n");
