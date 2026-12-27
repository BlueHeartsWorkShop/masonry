export const exampleTabs = [
  { title: "React", file: "Gallery.tsx" },
  { title: "Vue 3", file: "Gallery.vue" },
  { title: "Svelte 5", file: "Gallery.svelte" },
  { title: "Web Components", file: "gallery-wc.html" },
  { title: "Vanilla Core", file: "gallery.html" },
];

export interface Settings {
  columns: "auto" | "2" | "3" | "4";
  minColumnWidth: number;
  gap: number;
  dir: "ltr" | "rtl";
  native: "auto" | "off";
  preserveScroll: "anchor" | "none";
  rendering: "standard" | "content-visibility" | "virtual";
}

export const defaults: Settings = {
  columns: "auto",
  minColumnWidth: 185,
  gap: 16,
  dir: "ltr",
  native: "auto",
  preserveScroll: "anchor",
  rendering: "standard",
};

export function buildExamples({ columns, minColumnWidth, gap, dir, native, preserveScroll, rendering }: Settings) {
  const columnProp = columns === "auto" ? "" : `  columns={${columns}}\n`;
  const vueColumnProp = columns === "auto" ? "" : `    :columns="${columns}"\n`;
  const wcColumnAttr = columns === "auto" ? "" : ` columns="${columns}"`;
  const renderProps =
    rendering === "virtual"
      ? `\n  virtual\n  overscan={240}\n  estimatedItemHeight={260}`
      : rendering === "content-visibility"
        ? `\n  contentVisibility\n  estimatedItemHeight={260}`
        : "";
  const vueRenderProps =
    rendering === "virtual"
      ? `\n    virtual\n    :overscan="240"\n    :estimated-item-height="260"`
      : rendering === "content-visibility"
        ? `\n    content-visibility\n    :estimated-item-height="260"`
        : "";
  const wcRenderAttrs =
    rendering === "virtual"
      ? ` virtual overscan="240" estimated-item-height="260"`
      : rendering === "content-visibility"
        ? ` content-visibility="auto" estimated-item-height="260"`
        : "";
  const props = `${columnProp}  minColumnWidth="${minColumnWidth}px"
  gap="${gap}px"
  dir="${dir}"
  native="${native}"
  preserveScroll="${preserveScroll}"${renderProps}`;
  const tracks = columns === "auto" ? "" : `\n  --masonry-columns: repeat(${columns}, minmax(0, 1fr));`;

  return [
    `import { Masonry } from '@blueheartsworkshop/masonry-react';

const cards = [
  { id: 1, title: 'Dunes', height: 160 },
  { id: 2, title: 'Tide pool', height: 240 },
  { id: 3, title: 'Ridge', height: 190 },
];

export function Gallery() {
  return (
    <Masonry
      items={cards}
      getKey={(card) => card.id}
${props}
      renderItem={(card) => (
        <article style={{ minHeight: card.height }}>{card.title}</article>
      )}
    />
  );
}`,
    `<script setup lang="ts">
import { Masonry } from '@blueheartsworkshop/masonry-vue';

const cards = [
  { id: 1, title: 'Dunes', height: 160 },
  { id: 2, title: 'Tide pool', height: 240 },
  { id: 3, title: 'Ridge', height: 190 },
];
</script>

<template>
  <Masonry
    :items="cards"
    :item-key="(card) => card.id"
${vueColumnProp}    min-column-width="${minColumnWidth}px"
    gap="${gap}px"
    dir="${dir}"
    native="${native}"
    preserve-scroll="${preserveScroll}"${vueRenderProps}
  >
    <template #item="{ item }">
      <article :style="{ minHeight: item.height + 'px' }">
        {{ item.title }}
      </article>
    </template>
  </Masonry>
</template>`,
    `<script lang="ts">
  import { Masonry } from '@blueheartsworkshop/masonry-svelte';

  const cards = [
    { id: 1, title: 'Dunes', height: 160 },
    { id: 2, title: 'Tide pool', height: 240 },
    { id: 3, title: 'Ridge', height: 190 }
  ];
</script>

<Masonry
  items={cards}
  key={(card) => card.id}
${props}
>
  {#snippet item(card)}
    <article style:min-height={card.height + 'px'}>
      {card.title}
    </article>
  {/snippet}
</Masonry>`,
    `<script type="module">
  import '@blueheartsworkshop/masonry-wc';
  import '@blueheartsworkshop/masonry-wc/styles.css';
</script>

<bh-masonry${wcColumnAttr} min-column-width="${minColumnWidth}px" gap="${gap}px" dir="${dir}" native="${native}" preserve-scroll="${preserveScroll}"${wcRenderAttrs}>
  <article style="min-height: 160px">Dunes</article>
  <article style="min-height: 240px">Tide pool</article>
  <article style="min-height: 190px">Ridge</article>
</bh-masonry>`,
    `<style>
  #gallery {${tracks}
    --masonry-min-col-width: ${minColumnWidth}px;
    --masonry-gap: ${gap}px;
  }
</style>

<div id="gallery" class="bh-masonry" dir="${dir}">
  <article style="min-height: 160px">Dunes</article>
  <article style="min-height: 240px">Tide pool</article>
  <article style="min-height: 190px">Ridge</article>
</div>

<script type="module">
  import { createMasonry } from '@blueheartsworkshop/masonry';
  import '@blueheartsworkshop/masonry/styles.css';

  const engine = createMasonry(document.querySelector('#gallery'), {
    native: '${native}',
    preserveScroll: '${preserveScroll}'
  });

  // Call engine.destroy() when removing the gallery.
</script>`,
  ];
}

export function highlight(code: string) {
  const tokens =
    /\/\/[^\n]*|'[^'\n]*'|"[^"\n]*"|\b(?:import|from|const|let|export|function|return)\b|<\/?[a-zA-Z][\w-]*|\b\d+\b/g;

  return code.split(new RegExp(`(${tokens.source})`, "g")).map((value, index) => ({
    value,
    kind:
      index % 2 === 0
        ? undefined
        : value.startsWith("//")
          ? "comment"
          : /^['"]/.test(value)
            ? "string"
            : /^\d/.test(value)
              ? "number"
              : "keyword",
  }));
}
