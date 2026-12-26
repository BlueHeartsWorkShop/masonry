import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "site-dist");
const slugs = ["api", "behavior", "comparison", "customizing", "theming", "performance", "storybook", "releasing"];
const template = readFileSync(path.join(output, "index.html"), "utf8");

function heading(slug) {
  const match = /^# (.+)$/m.exec(readFileSync(path.join(root, "docs", `${slug}.md`), "utf8"));
  if (!match) throw new Error(`docs/${slug}.md has no level-one heading`);
  return match[1].replaceAll("`", "").trim();
}

function writePage(route, title) {
  const escaped = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  // A relative SITE_BASE has to climb back to the site root from the nested page.
  const up = "../".repeat(route.split("/").length);
  const html = template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escaped} · svelte-masonry</title>`)
    .replace(/\b(src|href)="\.\//g, `$1="${up}`);
  mkdirSync(path.join(output, route), { recursive: true });
  writeFileSync(path.join(output, route, "index.html"), html);
}

cpSync(path.join(root, "docs/images"), path.join(output, "docs/images"), { recursive: true });
writePage("docs", heading(slugs[0]));
for (const slug of slugs) writePage(`docs/${slug}`, heading(slug));
console.log(`Prerendered ${slugs.length + 1} documentation pages`);
