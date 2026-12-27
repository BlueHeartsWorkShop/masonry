import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { renderMarkdown } from "../site/doc-render.js";
import { pageDescriptions, siteDescription, summarize } from "../site/seo-data.js";

const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "site-dist");
const origin = (process.env.SITE_ORIGIN ?? "https://blueheartsworkshop.github.io/masonry").replace(/\/$/, "");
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
const template = readFileSync(path.join(output, "index.html"), "utf8");

function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function heading(slug) {
  const match = /^# (.+)$/m.exec(readFileSync(path.join(root, "docs", `${slug}.md`), "utf8"));
  if (!match) throw new Error(`docs/${slug}.md has no level-one heading`);
  return match[1].replaceAll("`", "").trim().slice(0, 160);
}

function markdown(slug) {
  return readFileSync(path.join(root, "docs", `${slug}.md`), "utf8");
}

function description(slug) {
  const summary = pageDescriptions[slug] ?? summarize(markdown(slug));
  if (!summary) throw new Error(`docs/${slug}.md has no prose paragraph`);
  return summary;
}

// Static content for crawlers that don't run JavaScript. site/main.ts removes it before mounting.
function withBody(html, body) {
  const mountPoint = '<div id="app"></div>';
  if (!html.includes(mountPoint)) throw new Error(`index.html has no ${mountPoint}`);
  return html.replace(mountPoint, () => `<div id="app"><main class="container">${body}</main></div>`);
}

function docBody(slug, up) {
  const links = slugs.map((entry) => `<li><a href="${up}docs/${entry}/">${escapeHtml(heading(entry))}</a></li>`);
  return `<nav><ul>${links.join("")}</ul></nav><article class="prose">${renderMarkdown(markdown(slug), up, slugs)}</article>`;
}

function writePage(route, title, summary, slug) {
  const pageTitle = `${title} · masonry`;
  const canonical = route ? `${origin}/${route}/` : `${origin}/`;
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
  writeFileSync(path.join(output, route, "index.html"), withBody(html, docBody(slug, up)));
}

cpSync(path.join(root, "docs/images"), path.join(output, "docs/images"), { recursive: true });
writePage("docs", heading(slugs[0]), description(slugs[0]), slugs[0]);
for (const slug of slugs) writePage(`docs/${slug}`, heading(slug), description(slug), slug);

const docList = slugs
  .map(
    (slug) => `<li><a href="./docs/${slug}/">${escapeHtml(heading(slug))}</a>: ${escapeHtml(description(slug))}</li>`,
  )
  .join("");
const rootHtml = withBody(
  template,
  `<h1>@blueheartsworkshop/masonry</h1>
<p>${escapeHtml(siteDescription)}</p>
<ul>
<li>React 18/19, Vue 3, Svelte 5, Web Components, and Vanilla JS with zero runtime dependencies</li>
<li>Scroll preservation, native CSS Grid Lanes, DOM virtualization, content-visibility, and lazy images</li>
<li>RTL support and SSR-safe imports</li>
</ul>
<pre><code>pnpm add @blueheartsworkshop/masonry-react # or -vue / -svelte / -wc</code></pre>
<h2>Documentation</h2>
<ul>${docList}</ul>
<p><a href="./storybook/">Storybook</a> · <a href="https://github.com/BlueHeartsWorkShop/masonry">GitHub</a> · <a href="./llms.txt">llms.txt</a></p>`,
);
writeFileSync(path.join(output, "index.html"), rootHtml);

// GitHub Pages serves 404.html at any depth, so its URLs can't be relative.
const { SITE_BASE } = process.env;
const basePath = SITE_BASE?.startsWith("/") ? SITE_BASE : new URL(`${origin}/`).pathname;
writeFileSync(path.join(output, "404.html"), rootHtml.replace(/\b(src|href)="\.\//g, `$1="${basePath}`));
writeFileSync(path.join(output, ".nojekyll"), "");

writeFileSync(path.join(output, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
const sitemapRoutes = ["", "docs/", ...slugs.map((slug) => `docs/${slug}/`), "storybook/", "llms.txt"];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes
  .map((route) => `  <url><loc>${origin}/${route}</loc></url>`)
  .join("\n")}\n</urlset>\n`;
writeFileSync(path.join(output, "sitemap.xml"), sitemap);
console.log(`Prerendered ${slugs.length + 1} documentation pages and generated 404.html, robots.txt, and sitemap.xml`);
