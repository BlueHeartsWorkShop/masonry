import { Marked } from "marked";
import type { Language } from "./i18n";

export const docs = [
  { slug: "api", enTitle: "API reference", koTitle: "API 레퍼런스" },
  { slug: "behavior", enTitle: "Layout and scroll behavior", koTitle: "레이아웃 및 스크롤 동작" },
  { slug: "comparison", enTitle: "Comparison", koTitle: "비교" },
  { slug: "customizing", enTitle: "Customization", koTitle: "커스터마이징" },
  { slug: "theming", enTitle: "Theming", koTitle: "테마" },
  { slug: "performance", enTitle: "Performance", koTitle: "성능" },
  { slug: "storybook", enTitle: "Storybook", koTitle: "Storybook" },
  { slug: "troubleshooting", enTitle: "Troubleshooting", koTitle: "트러블슈팅" },
  { slug: "releasing", enTitle: "Releasing", koTitle: "릴리스" },
] as const;

export type DocSlug = (typeof docs)[number]["slug"];

export function isDocSlug(value: string): value is DocSlug {
  return docs.some((doc) => doc.slug === value);
}

const sources = import.meta.glob<string>("../docs/*.md", { query: "?raw", import: "default", eager: true });
const repository = "https://github.com/BlueHeartsWorkShop/masonry/blob/main/";

function escapeAttribute(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function resolveLink(href: string, base: string): { href: string; lang?: Language } {
  if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(href)) return { href };

  const [, file, hash = ""] = /^([^#]*)(#.*)?$/.exec(href) ?? ["", href];
  const doc = /^(?:\.\/)?([\w-]+?)(\.ko)?\.md$/.exec(file);
  if (doc && isDocSlug(doc[1])) return { href: `${base}docs/${doc[1]}/${hash}`, lang: doc[2] ? "ko" : "en" };

  const image = /^(?:\.\/)?images\/(.+)$/.exec(file);
  if (image) return { href: `${base}docs/images/${image[1]}` };

  // Everything else lives only in the repository. Paths are relative to docs/.
  return { href: new URL(href, `${repository}docs/`).href };
}

// Matches GitHub's heading anchors, so links that work in the repository also work here.
function anchor(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");
}

export function renderDoc(slug: DocSlug, lang: Language, base: string): string {
  const source = sources[`../docs/${slug}${lang === "ko" ? ".ko" : ""}.md`];
  if (source === undefined) throw new Error(`Missing documentation source: ${slug} (${lang})`);

  const used = new Map<string, number>();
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
        const target = resolveLink(href, base);
        const language = target.lang ? ` data-doc-lang="${target.lang}"` : "";
        const tooltip = title ? ` title="${escapeAttribute(title)}"` : "";
        return `<a href="${escapeAttribute(target.href)}"${language}${tooltip}>${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href, title, text }) {
        const tooltip = title ? ` title="${escapeAttribute(title)}"` : "";
        const url = escapeAttribute(resolveLink(href, base).href);
        return `<img src="${url}" alt="${escapeAttribute(text)}"${tooltip}>`;
      },
    },
  });

  // Wide tables and code blocks scroll, so they need to be reachable from the keyboard.
  return marked
    .parse(source, { async: false })
    .replaceAll("<table>", '<div class="table-wrap" tabindex="0"><table>')
    .replaceAll("</table>", "</table></div>")
    .replaceAll("<pre>", '<pre tabindex="0">');
}
