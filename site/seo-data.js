// SEO text shared by the client (seo.ts) and the Node prerender script.

export const siteTitle = "@blueheartsworkshop/masonry · Multi-Framework Masonry Docs & Playground";

export const siteDescription =
  "Documentation and interactive playground for @blueheartsworkshop/masonry, a responsive multi-framework masonry layout library for React, Vue 3, Svelte 5, and Web Components.";

/** Hand-written English descriptions. Other pages use the first paragraph of their Markdown. */
export const pageDescriptions = {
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

/**
 * Returns the first prose paragraph after the level-one heading, cut to at most 160 characters.
 * @param {string} source Markdown
 */
export function summarize(source) {
  const blocks = source.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/, "").split(/\r?\n\s*\r?\n/);
  const start = blocks.findIndex((block) => block.trim().startsWith("# "));
  const prose = blocks
    .slice(start + 1)
    .map((block) => block.trim())
    .filter((block) => block && !/^(?:#|\[|<|\||```|!)/.test(block))
    .map((block) =>
      block
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/[*>#]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .find(Boolean);
  if (!prose || prose.length <= 160) return prose;
  const cut = prose.slice(0, 159);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}
