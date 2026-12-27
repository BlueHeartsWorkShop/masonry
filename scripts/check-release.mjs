import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const args = process.argv.slice(2);
const release = args.includes("--release");
const notesIndex = args.indexOf("--notes");
const notesFile = notesIndex >= 0 ? args[notesIndex + 1] : undefined;
const flags = notesIndex >= 0 ? [...args.slice(0, notesIndex), ...args.slice(notesIndex + 2)] : args;

if (flags.some((flag) => flag !== "--release") || (notesIndex >= 0 && (!notesFile || notesFile.startsWith("--")))) {
  console.error("Usage: node scripts/check-release.mjs [--release] [--notes <file>]");
  process.exit(1);
}

const packageDirs = ["packages/core", "packages/react", "packages/vue", "packages/svelte", "packages/wc"];
const versions = packageDirs.map((dir) => ({
  dir,
  version: JSON.parse(read(`${dir}/package.json`)).version,
}));
const version = versions[0].version;

const number = "(?:0|[1-9][0-9]*)";
const prerelease = `(?:${number}|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)`;
const semver = new RegExp(
  `^${number}\\.${number}\\.${number}(?:-${prerelease}(?:\\.${prerelease})*)?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$`,
);
if (typeof version !== "string" || version !== version.trim() || !semver.test(version)) {
  console.error(`Package version "${version}" is not valid SemVer`);
  process.exit(1);
}

const errors = [];
for (const entry of versions) {
  if (entry.version !== version) {
    errors.push(`${entry.dir}/package.json version "${entry.version}" does not match core version "${version}"`);
  }
}

const site = "site/App.svelte";
const badge = `>v${version}<`;
if (existsSync(path.join(root, site)) && !read(site).includes(badge)) {
  errors.push(`${site} must contain the version badge "${badge}"`);
}

const heading = `## [${version}] - `;
let notes;
for (const file of ["CHANGELOG.md", "CHANGELOG.ko.md"]) {
  const lines = read(file).split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(heading) && line.slice(heading.length).trim());
  if (start === -1) {
    errors.push(`${file} has no "${heading}<date>" section`);
    continue;
  }

  const date = lines[start].slice(heading.length).trim();
  if (release && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toJSON()?.slice(0, 10) !== date)) {
    errors.push(`${file} needs a valid YYYY-MM-DD release date for ${version} (found "${date}")`);
  }

  if (file === "CHANGELOG.md") {
    const end = lines.findIndex((line, index) => index > start && line.startsWith("## ["));
    notes = lines
      .slice(start + 1, end === -1 ? lines.length : end)
      .join("\n")
      .trim();
  }
}

if (release) {
  const tag = `v${version}`;
  if (execFileSync("git", ["tag", "--list", tag], { cwd: root, encoding: "utf8" }).trim()) {
    errors.push(`Tag ${tag} already exists. Bump the version before releasing.`);
  }
}

if (errors.length) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

if (notesFile) writeFileSync(notesFile, `${notes}\n`);
console.log(`Release check passed (${version} across ${versions.length} packages)`);
