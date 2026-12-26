export const exampleTabs = [
  { title: "Svelte 5", file: "Gallery.svelte" },
  { title: "MasonryImage", file: "ImageGallery.svelte" },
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
  const renderProps =
    rendering === "virtual"
      ? `\n  virtual\n  overscan={240}\n  estimatedItemHeight={260}`
      : rendering === "content-visibility"
        ? `\n  contentVisibility\n  estimatedItemHeight={260}`
        : "";
  const props = `${columnProp}  minColumnWidth="${minColumnWidth}px"
  gap="${gap}px"
  dir="${dir}"
  native="${native}"
  preserveScroll="${preserveScroll}"${renderProps}`;
  const tracks = columns === "auto" ? "" : `\n  --masonry-columns: repeat(${columns}, minmax(0, 1fr));`;

  return [
    `<script lang="ts">
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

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
    `<script lang="ts">
  import { Masonry, MasonryImage } from '@blueheartsworkshop/svelte-masonry';

  let { photos }: {
    photos: {
      src: string;
      alt: string;
      width: number;
      height: number;
    }[];
  } = $props();
</script>

<Masonry
  items={photos}
  key={(photo) => photo.src}
${props}
>
  {#snippet item(photo)}
    <MasonryImage
      src={photo.src}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
    />
  {/snippet}
</Masonry>`,
    `<style>
  #gallery {${tracks}
    --masonry-min-col-width: ${minColumnWidth}px;
    --masonry-gap: ${gap}px;
  }
</style>

<div id="gallery" class="sm-masonry" dir="${dir}">
  <article style="min-height: 160px">Dunes</article>
  <article style="min-height: 240px">Tide pool</article>
  <article style="min-height: 190px">Ridge</article>
</div>

<script type="module">
  import { createMasonry } from '@blueheartsworkshop/svelte-masonry/core';
  import '@blueheartsworkshop/svelte-masonry/styles.css';

  const engine = createMasonry(document.querySelector('#gallery'), {
    native: '${native}',
    preserveScroll: '${preserveScroll}'
  });

  // Call engine.destroy() when removing the gallery.
</script>`,
  ];
}

export function highlight(code: string) {
  const tokens = /\/\/[^\n]*|'[^'\n]*'|"[^"\n]*"|\b(?:import|from|const|let)\b|<\/?[a-zA-Z][\w-]*|\b\d+\b/g;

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
