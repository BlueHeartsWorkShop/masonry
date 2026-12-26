# Customizing masonry

[한국어](./customizing.ko.md) · [← README](../README.md)

## Responsive columns and gaps

`Masonry` provides an inline-size container named `masonry` on the outer wrapper. Query it and set custom properties on the inner grid. Omit styling props for values you want the CSS cascade to control. The `:global(...)` selectors reach elements rendered inside the component from a Svelte style block.

```svelte
<script>
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';
</script>

<Masonry class="gallery">
  <article>A</article>
  <article>B</article>
  <article>C</article>
</Masonry>

<style>
  :global(.gallery > .sm-masonry) {
    --masonry-columns: minmax(0, 1fr);
    --masonry-gap: 0.75rem;
  }

  @container masonry (inline-size >= 32rem) {
    :global(.gallery > .sm-masonry) {
      --masonry-columns: repeat(2, minmax(0, 1fr));
      --masonry-col-gap: 1rem;
    }
  }

  @container masonry (inline-size >= 56rem) {
    :global(.gallery > .sm-masonry) {
      --masonry-columns: repeat(3, minmax(0, 1fr));
      --masonry-row-gap: 1.25rem;
    }
  }
</style>
```

### Fixed or fluid columns

| Goal                                        | Use                                                                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Keep a fixed count at any width             | `<Masonry columns={3}>` creates three equal tracks.                                                                                   |
| Set an exact count at each breakpoint       | Set `--masonry-columns` with `@container` rules as above.                                                                             |
| Let the grid fit as many tracks as possible | Omit `columns` and `--masonry-columns`. Use `minColumnWidth="14rem"` or set `--masonry-min-col-width` in CSS. The default is `16rem`. |

The fluid track template uses `auto-fill` and caps the minimum at `100%` so a single track can shrink to fit a narrow grid. Use `--masonry-gap` for both axes, and `--masonry-row-gap` or `--masonry-col-gap` to override an axis. Core callers can wrap `.sm-masonry` in `.sm-masonry-wrapper` after importing `@blueheartsworkshop/svelte-masonry/styles.css` to use the same named query container.

## Nested scroll containers

Bind the element that actually scrolls and pass its reference to `scrollContainer`. That element becomes the scroll anchor target and, when using `onreachend`, the sentinel's intersection root.

```svelte
<script lang="ts">
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  let panel = $state<HTMLDivElement>();
</script>

<div class="scroll-panel" bind:this={panel}>
  <Masonry scrollContainer={panel} minColumnWidth="12rem">
    <article>A</article>
    <article>B</article>
  </Masonry>
</div>

<style>
  .scroll-panel {
    max-block-size: 32rem;
    overflow: auto;
  }
</style>
```

With the core API, use `createMasonry(grid, { scrollContainer: panel })`. `MasonryImage` observes the viewport with its own `rootMargin`. To specify an element root for custom lazy-image behavior, use the core `observeLazyImage` helper with `{ root: panel }`.

## Infinite scroll

The component places the sentinel after the grid. Set a positive bottom `reachEndMargin` to start fetching before the user reaches the end. In this example, the app supplies the first page and exposes `/api/cards?cursor=…`, which returns a page of cards with unique IDs and a nullable cursor. The callback guards concurrent loads and stops when the cursor is exhausted.

```svelte
<script lang="ts">
  import { untrack } from 'svelte';
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  type Card = { id: string; title: string };
  type Page = { cards: Card[]; nextCursor: string | null };

  let { initial }: { initial: Page } = $props();
  const firstPage = untrack(() => initial);
  let cards = $state<Card[]>(firstPage.cards);
  let cursor = $state<string | null>(firstPage.nextCursor);
  let loading = $state(false);
  let failed = $state(false);

  async function loadMore() {
    if (loading || cursor === null) return;
    loading = true;
    failed = false;
    try {
      const response = await fetch(`/api/cards?cursor=${encodeURIComponent(cursor)}`);
      if (!response.ok) throw new Error(String(response.status));
      const page: Page = await response.json();
      cards = [...cards, ...page.cards];
      cursor = page.nextCursor;
    } catch {
      failed = true;
    } finally {
      loading = false;
    }
  }
</script>

<Masonry
  items={cards}
  key={(card) => card.id}
  onreachend={cursor === null || failed ? undefined : loadMore}
  reachEndMargin="0px 0px 320px"
>
  {#snippet item(card)}
    <article>{card.title}</article>
  {/snippet}

  {#snippet sentinel()}
    {#if loading}
      <span role="status">Loading…</span>
    {:else if failed}
      <button type="button" onclick={loadMore}>Retry</button>
    {:else if cursor !== null}
      <button type="button" onclick={loadMore}>Load more</button>
    {:else}
      <span>End of results</span>
    {/if}
  {/snippet}
</Masonry>
```

The observer fires on intersection notifications. If the sentinel remains in range after a page is appended, a new notification may require it to leave and re-enter. The button supports that case and environments without `IntersectionObserver`.

## Virtualizers and expanding cards

For external virtualization, have the virtualizer own the rendered window and the space reserved for omitted cards. Keep actual cards as direct grid children in normal flow and place spacers outside the grid so they aren't packed as cards. The engine packs the mounted sequence starting at the grid's first cell. A windowed slice therefore needs compatible column alignment and offsets from the virtualizer if it must preserve global positions.

Call `relayout()` after the virtualizer commits a new DOM range or after a manual size change. Use Svelte's `tick()` when the update is still pending. Item resizing is observed by default. This example disables that observer to show an explicit refresh.

```svelte
<script lang="ts">
  import { tick } from 'svelte';
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  let grid: { relayout(): void } | undefined = $state();
  let expanded = $state(false);

  async function toggleCard() {
    expanded = !expanded;
    await tick();
    grid?.relayout();
  }
</script>

<Masonry bind:this={grid} observeItemResize={false}>
  <article>
    <button type="button" onclick={toggleCard} aria-expanded={expanded}>Details</button>
    {#if expanded}<p>More card content</p>{/if}
  </article>
</Masonry>
```

If a virtualizer owns scroll correction, use `preserveScroll="none"` to disable the engine's correction. Standalone engine users can call `engine.refresh()` at the same point.

## Image placeholders and motion

Pass `width` and `height` for the source dimensions and use `aspectRatio` when you want a different crop. The wrapper uses the specified ratio and the image fills it with `object-fit: cover`. If you omit the props that produce an inline ratio, you can set `aspect-ratio` on your wrapper class in CSS.

Use a custom class to scope skeleton and fade overrides. The built-in shimmer runs for `1.5s` per cycle and the fade takes `200ms`. This example changes the gradient, shimmer period, and fade time while honoring reduced-motion preferences.

```svelte
<script>
  import { MasonryImage } from '@blueheartsworkshop/svelte-masonry';
</script>

<MasonryImage
  class="gallery-photo"
  src="/photos/coast.jpg"
  alt="A rocky coastline"
  width={1200}
  height={800}
  aspectRatio="4 / 3"
/>

<style>
  :global(.gallery-photo.sm-masonry-image.pending) {
    background: linear-gradient(100deg, #dce5ee 20%, #f3f8fc 45%, #dce5ee 70%)
      100% / 220% 100%;
    animation: photo-shimmer 1.8s linear infinite;
  }

  :global(.gallery-photo.sm-masonry-image img) {
    transition: opacity 320ms ease-out;
  }

  @keyframes photo-shimmer {
    to { background-position: -100% 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.gallery-photo.sm-masonry-image.pending) { animation: none; }
    :global(.gallery-photo.sm-masonry-image img) { transition: none; }
  }
</style>
```

See [API reference](./api.md) for all props and [rendering performance](./performance.md) for image loading priorities.
