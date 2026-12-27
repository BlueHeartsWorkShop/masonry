import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "site-dist");
const siteUrl = "https://blueheartsworkshop.github.io/masonry";
const slugs = [
  "api",
  "behavior",
  "comparison",
  "customizing",
  "theming",
  "performance",
  "storybook",
  "troubleshooting",
  "releasing",
];
const pageDescriptions = {
  api: "Complete API reference for @blueheartsworkshop/masonry (Core, React, Vue 3, Svelte 5, and Web Components): props, methods, CSS custom properties, engine, virtualizer, and TypeScript types.",
  comparison:
    "Compare @blueheartsworkshop/masonry against CSS multi-column, absolute-positioned JS masonry, native CSS Grid Lanes, and standard CSS Grid.",
  theming:
    "Theme @blueheartsworkshop/masonry with CSS custom properties, container queries, light and dark mode, RTL support, and shimmer image placeholders.",
  performance:
    "Rendering performance guide for @blueheartsworkshop/masonry: read-compute-write batching, CLS prevention, LCP priority, DOM virtualization, and packing benchmarks.",
  storybook:
    "Interactive Storybook 11 catalog for @blueheartsworkshop/masonry components, layout modes, RTL, virtualization, and image loading states.",
  troubleshooting:
    "Troubleshooting manual for @blueheartsworkshop/masonry: rendering mode selection, failure symptoms and fixes, accessibility contract, CSP notes, and migration from svelte-masonry.",
  releasing:
    "Release checklist and multi-package npm publishing workflow for @blueheartsworkshop/masonry across Core, React, Vue 3, Svelte 5, and Web Components.",
};
const template = readFileSync(path.join(output, "index.html"), "utf8");

function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function heading(slug) {
  const match = /^# (.+)$/m.exec(readFileSync(path.join(root, "docs", `${slug}.md`), "utf8"));
  if (!match) throw new Error(`docs/${slug}.md has no level-one heading`);
  return match[1].replaceAll("`", "").trim();
}

function description(slug) {
  if (pageDescriptions[slug]) return pageDescriptions[slug];
  const source = readFileSync(path.join(root, "docs", `${slug}.md`), "utf8");
  const blocks = source.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/m, "").split(/\r?\n\s*\r?\n/);
  const start = blocks.findIndex((block) => block.trim().startsWith("# "));
  const prose = blocks
    .slice(start + 1)
    .map((block) => block.trim())
    .filter(
      (block) =>
        block && !block.startsWith("#") && !block.startsWith("[") && !block.startsWith("<") && !block.startsWith("|"),
    )
    .map((block) =>
      block
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/[*_>#]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .find(Boolean);
  if (!prose) throw new Error(`docs/${slug}.md has no prose paragraph`);
  return prose;
}

function writePage(route, title, summary) {
  const pageTitle = `${title} · masonry`;
  const canonical = route ? `${siteUrl}/${route}/` : `${siteUrl}/`;
  const up = "../".repeat(route.split("/").filter(Boolean).length);
  const html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(pageTitle)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(summary)}" />`,
    )
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${canonical}" />`)
    .replace(
      /<meta property="og:title" content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`,
    )
    .replace(
      /<meta property="og:description" content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtml(summary)}" />`,
    )
    .replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${canonical}" />`)
    .replace(
      /<meta name="twitter:title" content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`,
    )
    .replace(
      /<meta name="twitter:description" content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${escapeHtml(summary)}" />`,
    )
    .replace(/\b(src|href)="\.\//g, `$1="${up}`);
  mkdirSync(path.join(output, route), { recursive: true });
  writeFileSync(path.join(output, route, "index.html"), html);
}

cpSync(path.join(root, "docs/images"), path.join(output, "docs/images"), { recursive: true });
writePage("docs", heading(slugs[0]), description(slugs[0]));
for (const slug of slugs) writePage(`docs/${slug}`, heading(slug), description(slug));

writeFileSync(path.join(output, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
const sitemapRoutes = ["", "docs/", ...slugs.map((slug) => `docs/${slug}/`), "storybook/"];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes
  .map((route) => `  <url><loc>${siteUrl}/${route}</loc></url>`)
  .join("\n")}\n</urlset>\n`;
writeFileSync(path.join(output, "sitemap.xml"), sitemap);
console.log(`Prerendered ${slugs.length + 1} documentation pages and generated robots.txt and sitemap.xml`);
