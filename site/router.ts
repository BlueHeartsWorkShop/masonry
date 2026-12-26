import { type DocSlug, isDocSlug } from "./docs";

export type Route = { view: "playground" } | { view: "docs"; slug: DocSlug };

// A relative BASE_URL ("./") is only meaningful from the site root, so derive the root from the first URL.
export const base = import.meta.env.BASE_URL.startsWith("/")
  ? import.meta.env.BASE_URL
  : location.pathname.replace(/index\.html$/, "").replace(/(?:docs(?:\/[\w-]+)?\/?)?$/, "");

/** Returns undefined for URLs the app doesn't serve, such as Storybook or an image. */
export function matchRoute(pathname: string): Route | undefined {
  if (!pathname.startsWith(base)) return;
  const path = pathname.slice(base.length).replace(/index\.html$/, "");
  if (path === "") return { view: "playground" };

  const match = /^docs(?:\/([\w-]+))?\/?$/.exec(path);
  if (!match) return;
  const slug = match[1] ?? "";
  return { view: "docs", slug: isDocSlug(slug) ? slug : "api" };
}
