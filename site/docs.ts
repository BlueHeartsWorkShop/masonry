import { renderMarkdown } from "./doc-render.js";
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
export function docSource(slug: DocSlug, lang: Language): string {
  const source = sources[`../docs/${slug}${lang === "ko" ? ".ko" : ""}.md`];
  if (source === undefined) throw new Error(`Missing documentation source: ${slug} (${lang})`);
  return source;
}

export function renderDoc(slug: DocSlug, lang: Language, base: string): string {
  return renderMarkdown(
    docSource(slug, lang),
    base,
    docs.map((doc) => doc.slug),
  );
}
