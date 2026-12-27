<script lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";
import { SvelteSet } from "svelte/reactivity";
import { artwork } from "./artwork.js";

interface Props {
  title: string;
  description: string;
  layout?: "single" | "gallery" | "ratios";
  aspectRatio?: string;
  eager?: boolean;
  fetchpriority?: "high" | "low" | "auto";
  rootMargin?: string;
}

let {
  title,
  description,
  layout = "single",
  aspectRatio = "4 / 3",
  eager = false,
  fetchpriority,
  rootMargin = "0px",
}: Props = $props();

const variants = [
  { width: 480, height: 480, ratio: "1 / 1" },
  { width: 640, height: 480, ratio: "4 / 3" },
  { width: 800, height: 450, ratio: "16 / 9" },
  { width: 360, height: 480, ratio: "3 / 4" },
];
const singleImage = artwork(0);
const galleryItems = Array.from({ length: 24 }, (_, id) => {
  const variant = variants[id % variants.length];
  return { id, ...variant, image: artwork(id, variant.width, variant.height) };
});
const ratioItems = galleryItems.slice(0, variants.length);
const loaded = new SvelteSet<number>();
let replay = $state(0);
let viewport = $state<HTMLDivElement>();

function reload() {
  loaded.clear();
  replay += 1;
}
</script>

{#snippet imageCard(id: number, image: ReturnType<typeof artwork>, ratio: string, width?: number, height?: number)}
  <figure class="story-card">
    <MasonryImage
      src={image.src}
      alt={image.alt}
      aspectRatio={ratio}
      {width}
      {height}
      {eager}
      {fetchpriority}
      {rootMargin}
      onload={() => { loaded.add(id); }}
    />
    <figcaption class="story-card-content">
      <strong>{image.name}</strong>
      <span>{ratio}</span>
    </figcaption>
  </figure>
{/snippet}

<section class={['story-shell', { single: layout === 'single' }]}>
  <header class="story-heading">
    <h2>{title}</h2>
    <p>{description}</p>
  </header>

  {#key replay}
    {#if layout === 'gallery'}
      <p class="load-status" role="status">{loaded.size} / {galleryItems.length} images loaded</p>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (The scroll area needs keyboard focus.) -->
      <div class="story-panel gallery" tabindex="0" role="region" aria-label="Scrollable image gallery" bind:this={viewport}>
        <Masonry items={galleryItems} key={(entry) => entry.id} minColumnWidth="11rem" scrollContainer={viewport} native="off">
          {#snippet item(entry)}
            {@render imageCard(entry.id, entry.image, entry.ratio, entry.width, entry.height)}
          {/snippet}
        </Masonry>
      </div>
    {:else if layout === 'ratios'}
      <div class="ratio-grid">
        {#each ratioItems as entry (entry.id)}
          {@render imageCard(entry.id, entry.image, entry.ratio, entry.width, entry.height)}
        {/each}
      </div>
    {:else}
      {@render imageCard(0, singleImage, aspectRatio)}
    {/if}
  {/key}
  {#if layout === 'single'}
    <div class="image-actions">
      <button class="story-button" onclick={reload}>Replay loading</button>
      <p class="load-status" role="status">{loaded.has(0) ? 'Image loaded' : 'Waiting for image'}</p>
    </div>
  {/if}
</section>

<style>
  .single {
    --story-width: 34rem;
  }

  figure {
    margin: 0;
  }

  figcaption {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.5rem;
  }

  figcaption span,
  .load-status {
    color: var(--sb-muted);
    font-size: 0.875rem;
  }

  figcaption span {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .image-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-block-start: 0.75rem;
  }

  .load-status {
    margin: 0 0 0.5rem;
  }

  .image-actions .load-status {
    margin: 0;
  }

  .gallery {
    block-size: 27rem;
    overflow: auto;
    padding: 0.75rem;
  }

  .gallery:focus-visible {
    outline: 2px solid var(--sb-focus);
    outline-offset: 3px;
  }

  .ratio-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    align-items: start;
    gap: 1rem;
  }
</style>
