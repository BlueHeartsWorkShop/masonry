// Markdown rendering shared by the client (docs.ts) and the Node prerender script.
import { Marked } from "marked";

const repository = "https://github.com/BlueHeartsWorkShop/masonry/blob/main/";

/** @param {string} value */
function escapeAttribute(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

/**
 * @param {string} href
 * @param {string} base
 * @param {readonly string[]} slugs
 * @returns {{ href: string; lang?: "en" | "ko" }}
 */
function resolveLink(href, base, slugs) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(href)) return { href };

  const [, file, hash = ""] = /^([^#]*)(#.*)?$/.exec(href) ?? ["", href];
  const doc = /^(?:\.\/)?([\w-]+?)(\.ko)?\.md$/.exec(file);
  if (doc && slugs.includes(doc[1])) return { href: `${base}docs/${doc[1]}/${hash}`, lang: doc[2] ? "ko" : "en" };

  const image = /^(?:\.\/)?images\/(.+)$/.exec(file);
  if (image) return { href: `${base}docs/images/${image[1]}` };

  // Everything else lives only in the repository. Paths are relative to docs/.
  return { href: new URL(href, `${repository}docs/`).href };
}

// Matches GitHub's heading anchors, so links that work in the repository also work here.
/** @param {string} text */
function anchor(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");
}

/**
 * @param {string} source Markdown from docs/
 * @param {string} base Site root that internal links start from
 * @param {readonly string[]} slugs Known documentation pages
 * @returns {string}
 */
export function renderMarkdown(source, base, slugs) {
  /** @type {Map<string, number>} */
  const used = new Map();
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth, text }) {
        const name = anchor(text);
        const seen = used.get(name) ?? 0;
        used.set(name, seen + 1);
        const id = seen ? `${name}-${seen}` : name;
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const target = resolveLink(href, base, slugs);
        const language = target.lang ? ` data-doc-lang="${target.lang}"` : "";
        const tooltip = title ? ` title="${escapeAttribute(title)}"` : "";
        return `<a href="${escapeAttribute(target.href)}"${language}${tooltip}>${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href, title, text }) {
        const tooltip = title ? ` title="${escapeAttribute(title)}"` : "";
        const url = escapeAttribute(resolveLink(href, base, slugs).href);
        return `<img src="${url}" alt="${escapeAttribute(text)}"${tooltip}>`;
      },
    },
  });

  // Wide tables and code blocks scroll, so they need to be reachable from the keyboard.
  return marked
    .parse(source, { async: false })
    .toString()
    .replaceAll("<table>", '<div class="table-wrap" tabindex="0"><table>')
    .replaceAll("</table>", "</table></div>")
    .replaceAll("<pre>", '<pre tabindex="0">');
}
