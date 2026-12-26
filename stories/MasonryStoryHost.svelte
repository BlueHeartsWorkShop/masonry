<script lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/svelte-masonry";
import type {
  MasonryLayoutMetrics,
  NativeMasonryMode,
  ScrollPreserveStrategy,
} from "@blueheartsworkshop/svelte-masonry/core";
import { artwork } from "./artwork.js";

interface Props {
  title: string;
  description: string;
  columns?: number;
  minColumnWidth?: string;
  gap?: string;
  native?: NativeMasonryMode;
  preserveScroll?: ScrollPreserveStrategy;
  dir?: "ltr" | "rtl" | "auto";
  itemCount?: number;
  showImages?: boolean;
  showScrollControls?: boolean;
  enableInfiniteScroll?: boolean;
  narrowContainer?: boolean;
  compareNative?: boolean;
  useChildren?: boolean;
  virtual?: boolean;
  overscan?: number;
  estimatedItemHeight?: number;
  contentVisibility?: boolean;
}

let {
  title,
  description,
  columns,
  minColumnWidth,
  gap = "1rem",
  native = "auto",
  preserveScroll = "anchor",
  dir = "ltr",
  itemCount = 9,
  showImages = true,
  showScrollControls = false,
  enableInfiniteScroll = false,
  narrowContainer = false,
  compareNative = false,
  useChildren = false,
  virtual = false,
  overscan = 300,
  estimatedItemHeight = 280,
  contentVisibility = false,
}: Props = $props();

const batchSize = 6;
const maxBatches = 3;
const notes = [
  "Follow the headland path to a sheltered inlet.",
  "An exposed stretch of trail with views across the valley. Bring an extra layer for the ridge.",
  "Look for bands of red sandstone along the shore.",
  "Take the longer loop past the lake. The north bank stays shaded, and the footbridge has a clear view of the peaks.",
  "A quiet route through ferns and moss under the canopy.",
  "The west-facing overlook catches the last evening light.",
];
const ratios = ["4 / 3", "5 / 6", "16 / 9", "3 / 4", "1 / 1", "3 / 2"];
let scrollContainer = $state<HTMLDivElement>();
let expanded = $state(false);
let batches = $state(0);
let mode = $state<MasonryLayoutMetrics["mode"]>();
let offMode = $state<MasonryLayoutMetrics["mode"]>();
let renderedCount = $state<number>();
const nested = $derived(showScrollControls || enableInfiniteScroll || virtual);
const total = $derived(itemCount + (enableInfiniteScroll ? batches * batchSize : 0));
const cards = $derived(
  Array.from({ length: total }, (_, index) => ({
    id: index,
    ...artwork(index),
    note: notes[index % notes.length],
    ratio: ratios[index % ratios.length],
  })),
);

function appendBatch() {
  if (batches < maxBatches) batches += 1;
}

function jumpToAnchor() {
  const viewport = scrollContainer;
  const target = viewport?.querySelector('[data-card="4"]');
  if (!viewport || !target) return;
  viewport.scrollTop +=
    target.getBoundingClientRect().top - viewport.getBoundingClientRect().top - viewport.clientTop + 8;
}
</script>

{#snippet card(entry: (typeof cards)[number])}
  <article
    class="story-card"
    data-card={entry.id}
    style:min-block-size={showScrollControls ? `${[100, 216, 240, 120][entry.id] ?? 132}px` : undefined}
  >
    {#if showImages}
      <MasonryImage src={entry.src} alt={entry.alt} aspectRatio={entry.ratio} />
    {/if}
    <div class="story-card-content">
      <h3>{entry.name}</h3>
      <p>{entry.note}</p>
      {#if showScrollControls && entry.id === 0 && expanded}
        <div class="extra-note">
          <p>The lower footpath opens at low tide. Check the tide table before heading down to the beach.</p>
        </div>
      {/if}
    </div>
  </article>
{/snippet}

{#snippet endMarker()}
  <p class="end-marker" role="status">
    {#if batches < maxBatches}
      {total} cards · Scroll here to load {batchSize} more
    {:else}
      All {total} cards loaded
    {/if}
  </p>
{/snippet}

{#snippet grid(nativeSetting: NativeMasonryMode, onlayout?: (metrics: MasonryLayoutMetrics) => void)}
  {#if useChildren}
    <Masonry {columns} {minColumnWidth} {gap} native={nativeSetting} {preserveScroll} {dir}>
      {#snippet children()}
        {#each cards as entry (entry.id)}
          {@render card(entry)}
        {/each}
      {/snippet}
    </Masonry>
  {:else}
    <Masonry
      items={cards}
      key={(entry) => entry.id}
      item={card}
      {columns}
      {minColumnWidth}
      {gap}
      native={nativeSetting}
      {preserveScroll}
      {dir}
      {scrollContainer}
      {virtual}
      {overscan}
      {estimatedItemHeight}
      {contentVisibility}
      hasMore={batches < maxBatches}
      onlayout={(next) => {
        renderedCount = next.renderedCount;
        onlayout?.(next);
      }}
      onreachend={enableInfiniteScroll ? appendBatch : undefined}
      sentinel={enableInfiniteScroll ? endMarker : undefined}
      reachEndMargin="0px"
    />
  {/if}
{/snippet}

<section class={['story-shell', { narrow: narrowContainer }]}>
  <header class="story-heading">
    <h2>{title}</h2>
    <p>{description}</p>
    {#if virtual && renderedCount !== undefined}
      <p class="virtual-status" role="status">Mounted DOM nodes: <strong>{renderedCount}</strong> / {total}</p>
    {/if}
  </header>

  {#if compareNative}
    <div class="comparison">
      <section class="story-panel comparison-panel">
        <h3><code>native="{native}"</code> <span data-mode={mode}>{mode ?? 'Detecting…'}</span></h3>
        {@render grid(native, ({ mode: active }) => { mode = active; })}
      </section>
      <section class="story-panel comparison-panel">
        <h3><code>native="off"</code> <span data-mode={offMode}>{offMode ?? 'Detecting…'}</span></h3>
        {@render grid('off', ({ mode: active }) => { offMode = active; })}
      </section>
    </div>
  {:else if nested}
    <div class="story-panel scroll-panel">
      {#if showScrollControls}
        <div class="scroll-actions">
          <button class="story-button" onclick={jumpToAnchor} disabled={itemCount < 5}>Jump to anchor</button>
          <button class="story-button" onclick={() => { expanded = !expanded; }} aria-pressed={expanded}>
            {expanded ? 'Collapse first card' : 'Expand first card'}
          </button>
        </div>
      {/if}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (The scroll area needs keyboard focus.) -->
      <div class="scroll-viewport" tabindex="0" role="region" aria-label={title} bind:this={scrollContainer}>
        {@render grid(native)}
      </div>
    </div>
  {:else}
    {@render grid(native)}
  {/if}
</section>

<style>
  .narrow {
    --story-width: 30rem;
  }

  .comparison {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
    gap: 1rem;
  }

  .comparison-panel {
    padding: 0.85rem;
  }

  .comparison-panel h3 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin: 0 0 0.75rem;
    font-size: 0.9rem;
  }

  [data-mode] {
    padding: 0.15rem 0.5rem;
    border: 1px solid var(--sb-border);
    border-radius: 1rem;
    background: var(--sb-card);
    color: var(--sb-accent);
    font: 650 0.8rem var(--sb-font);
  }

  .scroll-panel {
    overflow: clip;
  }

  .scroll-actions {
    position: sticky;
    inset-block-start: 0;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding: 0.65rem 0.85rem;
    border-block-end: 1px solid var(--sb-border);
    background: var(--sb-card);
  }

  .scroll-viewport {
    block-size: 25rem;
    overflow: auto;
    overflow-anchor: none;
    padding: 0.85rem;
  }

  .scroll-viewport:focus-visible {
    outline: 2px solid var(--sb-focus);
    outline-offset: -3px;
  }

  .extra-note {
    display: flex;
    align-items: center;
    min-block-size: 5.75rem;
  }

  .end-marker {
    margin: 0.85rem 0 0;
    padding: 0.6rem;
    border: 1px dashed var(--sb-border);
    border-radius: 0.5rem;
    color: var(--sb-muted);
    text-align: center;
  }

  @container masonry (width < 32rem) {
    .story-card-content { padding: 0.55rem 0.65rem; }
    .story-card-content h3 { font-size: 0.95rem; }
  }
</style>
