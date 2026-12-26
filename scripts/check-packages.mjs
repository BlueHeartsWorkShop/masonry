import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = mkdtempSync(path.join(os.tmpdir(), "svelte-masonry-pack-"));
const requiredFiles = ["README.md", "LICENSE", "dist/styles/masonry.css", "dist/index.js", "dist/core/index.js"];

try {
  execFileSync("pnpm", ["pack", "--pack-destination", out], { cwd: root, stdio: "inherit" });
  const tarballs = readdirSync(out).filter((file) => file.endsWith(".tgz"));
  if (tarballs.length !== 1) throw new Error(`Expected one packed tarball, got ${tarballs.length}`);

  const tarball = path.join(out, tarballs[0]);
  const checks = [
    ["publint", "run", "--strict", tarball],
    ["attw", tarball, "--profile", "esm-only", "--exclude-entrypoints", "styles.css"],
  ];
  const errors = [];
  for (const [tool, ...args] of checks) {
    try {
      execFileSync("pnpm", ["exec", tool, ...args], { cwd: root, stdio: "inherit" });
    } catch {
      errors.push(`${tool} failed`);
    }
  }

  const manifest = execFileSync("tar", ["-xzOf", tarball, "package/package.json"], { encoding: "utf8" });
  if (manifest.includes("workspace:")) errors.push('Packed package.json contains a "workspace:" range');

  const files = new Set(execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" }).split(/\r?\n/));
  for (const file of requiredFiles) {
    if (!files.has(`package/${file}`)) errors.push(`${file} is missing from the tarball`);
  }

  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log("Package passed publint, attw, and tarball checks");
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
