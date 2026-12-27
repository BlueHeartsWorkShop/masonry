import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const packages = [
  { dir: "packages/core", required: ["README.md", "LICENSE", "dist/styles.css", "dist/index.js", "dist/index.d.ts"] },
  { dir: "packages/react", required: ["README.md", "LICENSE", "dist/styles.css", "dist/index.js", "dist/index.d.ts"] },
  { dir: "packages/vue", required: ["README.md", "LICENSE", "dist/styles.css", "dist/index.js", "dist/index.d.ts"] },
  { dir: "packages/svelte", required: ["README.md", "LICENSE", "dist/styles.css", "dist/index.js", "dist/index.d.ts"] },
  { dir: "packages/wc", required: ["README.md", "LICENSE", "dist/styles.css", "dist/index.js", "dist/index.d.ts"] },
];

const errors = [];

for (const pkg of packages) {
  const pkgRoot = path.join(root, pkg.dir);
  const out = mkdtempSync(path.join(os.tmpdir(), "masonry-pack-"));
  try {
    console.log(`\nChecking ${pkg.dir}...`);
    execFileSync("pnpm", ["pack", "--pack-destination", out], { cwd: pkgRoot, stdio: "inherit" });
    const tarballs = readdirSync(out).filter((file) => file.endsWith(".tgz"));
    if (tarballs.length !== 1) {
      errors.push(`${pkg.dir}: Expected one packed tarball, got ${tarballs.length}`);
      continue;
    }

    const tarball = path.join(out, tarballs[0]);
    const checks = [
      ["publint", "run", "--strict", tarball],
      ["attw", tarball, "--profile", "esm-only", "--exclude-entrypoints", "styles.css"],
    ];
    for (const [tool, ...args] of checks) {
      try {
        execFileSync("pnpm", ["exec", tool, ...args], { cwd: root, stdio: "inherit" });
      } catch {
        errors.push(`${pkg.dir}: ${tool} failed`);
      }
    }

    const manifest = execFileSync("tar", ["-xzOf", tarball, "package/package.json"], { encoding: "utf8" });
    if (manifest.includes("workspace:")) {
      errors.push(`${pkg.dir}: Packed package.json contains a "workspace:" range`);
    }

    const files = new Set(execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" }).split(/\r?\n/));
    for (const file of pkg.required) {
      if (!files.has(`package/${file}`)) {
        errors.push(`${pkg.dir}: ${file} is missing from the tarball`);
      }
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

if (errors.length) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log(`\nAll ${packages.length} packages passed publint, attw, and tarball checks`);
}
