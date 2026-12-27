import { docSource } from "./docs";
import type { Language } from "./i18n";
import type { Route } from "./router";
import { pageDescriptions, siteDescription, siteTitle, summarize } from "./seo-data.js";

const siteUrl = "https://blueheartsworkshop.github.io/masonry/";

const korean = {
  title: "@blueheartsworkshop/masonry · 멀티 프레임워크 Masonry 문서와 Playground",
  description:
    "React, Vue 3, Svelte 5, Web Components를 지원하는 반응형 masonry 레이아웃 라이브러리 @blueheartsworkshop/masonry의 문서와 인터랙티브 Playground입니다.",
};

function setAttribute(selector: string, name: string, value: string) {
  document.head.querySelector(selector)?.setAttribute(name, value);
}

function describe(route: Route, language: Language, docTitle: string | undefined) {
  if (route.view === "playground") {
    return language === "ko" ? { ...korean, path: "" } : { title: siteTitle, description: siteDescription, path: "" };
  }
  const { slug } = route;
  const curated = language === "en" ? (pageDescriptions as Partial<Record<string, string>>)[slug] : undefined;
  // /docs/ shows the first page but keeps its own canonical URL, as in the prerendered HTML.
  const isIndex = /\/docs\/?(?:index\.html)?$/.test(location.pathname);
  return {
    title: `${docTitle} · masonry`,
    description: curated ?? summarize(docSource(slug, language)) ?? siteDescription,
    path: isIndex ? "docs/" : `docs/${slug}/`,
  };
}

export function syncSeo(route: Route, language: Language, docTitle?: string) {
  const { title, description, path } = describe(route, language, docTitle);
  const url = `${siteUrl}${path}`;

  document.title = title;
  document.documentElement.lang = language;
  setAttribute('meta[name="description"]', "content", description);
  setAttribute('link[rel="canonical"]', "href", url);
  setAttribute('meta[property="og:title"]', "content", title);
  setAttribute('meta[property="og:description"]', "content", description);
  setAttribute('meta[property="og:url"]', "content", url);
  setAttribute('meta[property="og:locale"]', "content", language === "ko" ? "ko_KR" : "en_US");
  setAttribute('meta[property="og:locale:alternate"]', "content", language === "ko" ? "en_US" : "ko_KR");
  setAttribute('meta[name="twitter:title"]', "content", title);
  setAttribute('meta[name="twitter:description"]', "content", description);
}
