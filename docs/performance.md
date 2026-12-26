# Rendering performance

[한국어](./performance.ko.md) · [← README](../README.md)

## Read → compute → write

JavaScript packing groups geometry reads before margin writes. For each layout pass the engine:

1. **Reads** computed grid columns and row gap, current inline block-start margins, and one border-box rectangle per selected item. Scroll capture reuses those rectangles.
2. **Computes** final offsets by simulating how each negative margin contributes to the grid row's height. The calculation is linear in the number of items, including the output array.
3. **Writes** changed `margin-block-start` values and clears margins that are no longer needed. Differences below `0.5px` skip a write when the previous inline value is empty or expressed in pixels.

No reset-and-remeasure pass is needed. The existing packing margins affect positions while the border-box height measurements give the input for the simulation. This avoids per-item write/read cycles that cause layout thrashing. When margin writes need scroll compensation, the engine reads the anchor position after the batch and can issue one scroll adjustment. In native mode the browser places the items and the engine skips the JavaScript geometry pass over item rectangles. [Layout algorithm and scroll anchoring](./behavior.md)

## Frame batching and change detection

Container or card resize, direct-child mutations, keyed list changes, and styling props can all request a layout. `scheduleLayout()` keeps at most one pending `requestAnimationFrame` per engine, coalescing requests before that frame. `relayout()` uses this queue, while the core `layout()` method runs immediately and cancels any pending frame.

There are zero runtime package dependencies. Svelte 5 is a peer dependency for the components. Svelte's list effect compares an ordered key signature by length and `Object.is` per key, with an early exit on a difference. A matching signature avoids scheduling from that effect. Card geometry changes can still trigger the resize observer even with stable keys. Each JavaScript pass measures the mounted cards, so browser profiling should use a representative number of rendered items.

## Prevent image-related CLS

Reserve the image area before its source arrives. For `MasonryImage`, provide both `width` and `height` so the component can derive its wrapper's `aspect-ratio` and emit the HTML dimensions on the image. Use `aspectRatio` when the card should reserve a different crop. On a plain `<img>`, provide the HTML dimensions and style the image to scale proportionally. Reserving space reduces Cumulative Layout Shift (CLS) from image loading, including for images rendered on the server and loaded lazily. [web.dev guide to optimizing CLS](https://web.dev/articles/optimize-cls)

## Shared intersection observers

The core `lazy-image.ts` helper pools `IntersectionObserver` instances by root, whitespace-normalized `rootMargin`, and sorted, deduplicated thresholds. When many images share those options, the pool uses one observer for their targets instead of one observer per image. The target registrations still scale with the number of images.

When a target intersects, its callbacks unregister before invoking the caller. Each target is unobserved when its last callback is gone. An empty pool disconnects its observer and removes its entry. `MasonryImage` uses this viewport pool and defaults to `rootMargin="200px 0px"`. The grid's optional end sentinel has its own observer.

## Prioritize the LCP image

Make an above-the-fold hero card eager when its image is likely to be the Largest Contentful Paint (LCP) element. With `eager`, `MasonryImage` renders the source in the initial HTML, including during SSR, and sets `loading="eager"`. Add `fetchpriority="high"` to hint that the browser should prioritize this request. Keep lower cards at the default `eager={false}`. Their sources are assigned near the viewport, and their images carry `loading="lazy"`. [web.dev guide to optimizing LCP](https://web.dev/articles/optimize-lcp)

```svelte
<script>
  import { MasonryImage } from '@blueheartsworkshop/svelte-masonry';
</script>

<MasonryImage
  src="/photos/hero.jpg"
  alt="A valley at sunrise"
  width={1200}
  height={800}
  eager
  fetchpriority="high"
/>

<MasonryImage
  src="/photos/trail.jpg"
  alt="A trail through the valley"
  width={960}
  height={720}
/>
```

Use `srcset` and `sizes` when providing multiple image widths. The loading priority affects request scheduling. A right-sized source also reduces transfer and decode work.

## DOM virtualization for large feeds

For feeds with hundreds or thousands of cards, enable `virtual` mode (`virtual`, `overscan`, `estimatedItemHeight`). `Masonry` switches to `position: absolute` + `transform: translate3d(x, y, 0)` positioning backed by `VirtualMasonryController`, mounting only items intersecting the scroll viewport plus `overscan`. Item heights are measured via `ResizeObserver` and cached by key with a `0.5px` hysteresis threshold, keeping DOM node count constant regardless of total list length.

```svelte
<Masonry
  {items}
  key={(card) => card.id}
  virtual
  overscan={300}
  estimatedItemHeight={280}
  {loading}
  {hasMore}
  onreachend={loadNextPage}
>
  {#snippet item(card)}
    <article>{card.title}</article>
  {/snippet}
</Masonry>
```

## Lightweight off-screen deferral (`content-visibility`)

When you want normal CSS Grid flow without absolute positioning, pass `contentVisibility` (optionally with `estimatedItemHeight` or `intrinsicSize`). This applies `content-visibility: auto` paired with `contain-intrinsic-size: auto none auto <height>px` so off-screen cards skip layout and paint while remembering their rendered heights to prevent scrollbar jumps. Pair this with `loading` and `hasMore` on `onreachend` to prevent duplicate pagination fetches.

## Packing micro-benchmark

`computeMasonryOffsets` runs in $O(n)$ with a single forward pass over item heights. Sample results from `pnpm bench` (Node 26, Apple Silicon, 500 samples after warmup):

|  Items | Columns | Median (ms) | p95 (ms) |   Ops/sec |
| -----: | ------: | ----------: | -------: | --------: |
|    100 |       4 |      0.0003 |   0.0003 | 3,952,569 |
|  1,000 |       4 |      0.0024 |   0.0031 |   419,653 |
| 10,000 |       4 |      0.0236 |   0.0274 |    42,306 |

See [image styling](./customizing.md) and the [API reference](./api.md).
