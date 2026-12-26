<script lang="ts">
import { type DocSlug, docs, renderDoc } from "./docs";
import type { Language } from "./i18n";
import { messages } from "./i18n";

interface Props {
  slug: DocSlug;
  language: Language;
  base: string;
}

let { slug, language, base }: Props = $props();

const t = $derived(messages[language]);
const titleKey = $derived(language === "ko" ? ("koTitle" as const) : ("enTitle" as const));
const index = $derived(docs.findIndex((doc) => doc.slug === slug));
const previous = $derived(docs[index - 1]);
const next = $derived(docs[index + 1]);
const html = $derived(renderDoc(slug, language, base));
</script>

<div class="docs-layout">
  <nav class="docs-sidebar" aria-label={t.docsNav}>
    <ul>
      {#each docs as doc (doc.slug)}
        <li>
          <a href={`${base}docs/${doc.slug}/`} aria-current={doc.slug === slug ? 'page' : undefined}>{doc[titleKey]}</a>
        </li>
      {/each}
    </ul>
  </nav>

  <div class="docs-main">
    <article class="prose">
      <!-- The source is the repository's own Markdown, bundled at build time. -->
      {@html html}
    </article>

    <nav class="docs-pager" aria-label={t.docsPager}>
      {#if previous}
        <a href={`${base}docs/${previous.slug}/`} rel="prev">
          <span>{t.previous}</span>
          {previous[titleKey]}
        </a>
      {/if}
      {#if next}
        <a class="next" href={`${base}docs/${next.slug}/`} rel="next">
          <span>{t.next}</span>
          {next[titleKey]}
        </a>
      {/if}
    </nav>
  </div>
</div>
