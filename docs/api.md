# API reference

[한국어](./api.ko.md) · [← README](../README.md)

## Entry points

| Import                                          | Exports and usage                                                                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `@blueheartsworkshop/svelte-masonry`            | `Masonry`, `MasonryImage`, and all core exports. Importing `Masonry` brings in the layout stylesheet. The components require Svelte 5. |
| `@blueheartsworkshop/svelte-masonry/core`       | Framework-independent engine, helpers, and TypeScript types. Import the stylesheet separately when using the bundled grid styles.      |
| `@blueheartsworkshop/svelte-masonry/styles.css` | Grid layout, named query container, native layout rules, and sentinel styles. Image styles are scoped inside `MasonryImage`.           |

## `<Masonry>`

### Props

| Prop                  | Type                                           | Default                                    | Description                                                                                                                                                                             |
| --------------------- | ---------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`               | `T[]`                                          | `undefined`                                | Data for keyed rendering. Supply `item` as well.                                                                                                                                        |
| `key`                 | `(item: T, index: number) => string \| number` | Item index                                 | Returns the key for each item. Use a stable unique ID for lists that reorder or insert items.                                                                                           |
| `item`                | `Snippet<[T, number]>`                         | `undefined`                                | Renders an item and its zero-based index inside a `.sm-masonry-item` wrapper.                                                                                                           |
| `children`            | `Snippet`                                      | `undefined`                                | Renders directly inside the grid when `items` and `item` are not both supplied. Use one direct HTML element per card.                                                                   |
| `columns`             | `number`                                       | `undefined` (fluid CSS tracks)             | A finite value of at least `1` sets `repeat(floor(columns), minmax(0, 1fr))` with the integer substituted. Other values leave the CSS override unset.                                   |
| `minColumnWidth`      | `string`                                       | `undefined` (CSS fallback `16rem`)         | Minimum track width in fluid mode, capped at the grid width by the default track template.                                                                                              |
| `gap`                 | `string`                                       | `undefined` (CSS fallback `1rem`)          | Shared fallback for row and column gaps.                                                                                                                                                |
| `rowGap`              | `string`                                       | `undefined` (falls back to the shared gap) | Overrides the block-axis gap.                                                                                                                                                           |
| `columnGap`           | `string`                                       | `undefined` (falls back to the shared gap) | Overrides the inline-axis gap.                                                                                                                                                          |
| `native`              | `NativeMasonryMode`                            | `'auto'`                                   | `'auto'` and `'force'` use native masonry when supported. `'off'` selects JavaScript packing.                                                                                           |
| `preserveScroll`      | `ScrollPreserveStrategy`                       | `'anchor'`                                 | Preserves a visible anchor during JavaScript packing. Set `'none'` to disable the engine's scroll adjustment.                                                                           |
| `scrollContainer`     | `HTMLElement \| Window \| null`                | `undefined` (grid's window)                | Scroll target for anchor preservation. An element also becomes the end sentinel's observer root. Omission or `null` uses the window for preservation and the viewport for intersection. |
| `observeItemResize`   | `boolean`                                      | `undefined` (effectively `true`)           | Observes changes to direct items' border boxes. The grid itself is still observed when this is `false`.                                                                                 |
| `dir`                 | `'ltr' \| 'rtl' \| 'auto'`                     | `undefined` (inherits)                     | Sets HTML direction on the outer wrapper.                                                                                                                                               |
| `class`               | `string`                                       | `undefined`                                | Adds classes to `.sm-masonry-wrapper`.                                                                                                                                                  |
| `onlayout`            | `(metrics: MasonryLayoutMetrics) => void`      | `undefined`                                | Receives a metrics snapshot after each completed layout pass.                                                                                                                           |
| `onreachend`          | `() => void`                                   | `undefined`                                | Called once per intersection entry when the end sentinel enters range while `hasMore` is `true` and `loading` is `false`.                                                               |
| `reachEndMargin`      | `string`                                       | `'200px 0px'`                              | Sets the end sentinel observer's `rootMargin`.                                                                                                                                          |
| `sentinel`            | `Snippet`                                      | `undefined`                                | Renders into `.sm-masonry-sentinel` after the grid. The wrapper exists if either `sentinel` or `onreachend` is supplied.                                                                |
| `loading`             | `boolean`                                      | `false`                                    | Suppresses `onreachend` calls while a page request is in flight and sets `aria-busy="true"` on `.sm-masonry-sentinel`.                                                                  |
| `hasMore`             | `boolean`                                      | `true`                                     | Disconnects the `onreachend` observer once set to `false` while keeping the optional `sentinel` snippet rendered.                                                                       |
| `virtual`             | `boolean`                                      | `false`                                    | Enables DOM virtualization (`position: absolute` + `translate3d`) so only items intersecting the viewport plus `overscan` are mounted. Requires `items` and `item`.                     |
| `overscan`            | `number`                                       | `300`                                      | Extra pixels kept mounted above and below the viewport in `virtual` mode.                                                                                                               |
| `estimatedItemHeight` | `number`                                       | `280`                                      | Estimated item height in pixels for unmeasured items in `virtual` mode and the default `contain-intrinsic-size` height when `contentVisibility` is enabled.                             |
| `contentVisibility`   | `boolean \| 'auto'`                            | `false`                                    | Applies `content-visibility: auto` and `contain-intrinsic-size` to direct grid items in non-virtual mode to defer off-screen layout and paint.                                          |
| `intrinsicSize`       | `string`                                       | `auto none auto <estimatedItemHeight>px`   | Overrides `--masonry-intrinsic-size` (`contain-intrinsic-size`) when `contentVisibility` is enabled.                                                                                    |

### Component method and DOM hooks

`relayout(): void` is available through `bind:this`. It refreshes the mounted engine's direct-item list and schedules a layout. A call before the engine is ready has no effect.

| Selector or attribute             | Meaning                                                                                                                                                                                                               |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.sm-masonry-wrapper`             | Outer element with named inline-size query container `masonry`.                                                                                                                                                       |
| `.sm-masonry`                     | Inner layout grid.                                                                                                                                                                                                    |
| `.sm-masonry-item`                | Item wrapper generated in data mode.                                                                                                                                                                                  |
| `.sm-masonry-sentinel`            | Optional sibling after the grid. It has a minimum block size of `1px` and is excluded from browser scroll anchoring.                                                                                                  |
| `data-masonry-mode`               | Set to `"native"`, `"js"`, or `"virtual"` on the grid.                                                                                                                                                                |
| `data-masonry-native`             | The component initially renders `"true"` for `'auto'` or `'force'` (non-virtual) so CSS can apply native rules before hydration. Once attached, the engine keeps `"true"` for native mode and removes it for JS mode. |
| `data-masonry-content-visibility` | Set to `"auto"` when `contentVisibility` is enabled in non-virtual mode.                                                                                                                                              |

### CSS custom properties

Set these on `.sm-masonry` or inherit them from an ancestor. Explicit styling props set inline custom properties on the grid. Omit the corresponding props to let your stylesheet control those values.

| Property                   | Prop             | CSS fallback                                                                     |
| -------------------------- | ---------------- | -------------------------------------------------------------------------------- |
| `--masonry-columns`        | `columns`        | `repeat(auto-fill, minmax(min(100%, var(--masonry-min-col-width, 16rem)), 1fr))` |
| `--masonry-min-col-width`  | `minColumnWidth` | `16rem`, used in the fluid track template                                        |
| `--masonry-gap`            | `gap`            | `1rem` on either axis without an axis-specific value                             |
| `--masonry-row-gap`        | `rowGap`         | `var(--masonry-gap, 1rem)`                                                       |
| `--masonry-col-gap`        | `columnGap`      | `var(--masonry-gap, 1rem)`                                                       |
| `--masonry-intrinsic-size` | `intrinsicSize`  | `auto none auto 280px` (used when `contentVisibility` is enabled)                |

## `<MasonryImage>`

### Props

| Prop            | Type                        | Default                                              | Description                                                                                                                                              |
| --------------- | --------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`           | `string`                    | Required                                             | Image URL. The component assigns it when eager or near the viewport.                                                                                     |
| `alt`           | `string`                    | Required                                             | Alternative text. Use an empty string for a decorative image.                                                                                            |
| `width`         | `number`                    | `undefined`                                          | Sets the image's HTML width. When both dimensions are truthy, the wrapper uses their ratio unless `aspectRatio` is supplied.                             |
| `height`        | `number`                    | `undefined`                                          | Sets the image's HTML height and pairs with `width` to derive the wrapper ratio.                                                                         |
| `aspectRatio`   | `string`                    | `undefined` (derived from dimensions when available) | Sets the wrapper's CSS `aspect-ratio`, for example `'16 / 9'`.                                                                                           |
| `eager`         | `boolean`                   | `false`                                              | Sets `src` and `srcset` immediately and renders `loading="eager"`. Otherwise sources wait for viewport intersection and the image uses `loading="lazy"`. |
| `fetchpriority` | `'high' \| 'low' \| 'auto'` | `undefined`                                          | Passes the fetch priority hint to the image.                                                                                                             |
| `rootMargin`    | `string`                    | `'200px 0px'`                                        | Expands or shrinks the viewport intersection region for lazy source assignment.                                                                          |
| `sizes`         | `string`                    | `undefined`                                          | Sets the image's responsive size hint.                                                                                                                   |
| `srcset`        | `string`                    | `undefined`                                          | Sets responsive source candidates once the source is ready.                                                                                              |
| `class`         | `string`                    | `undefined`                                          | Adds classes to the image wrapper.                                                                                                                       |
| `onload`        | `() => void`                | `undefined`                                          | Called when the current image loads successfully, including successful cached images detected at hydration.                                              |
| `onerror`       | `() => void`                | `undefined`                                          | Called when the current image reports a load error.                                                                                                      |

| Selector                       | Styles and state                                                                                                                                    |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.sm-masonry-image`            | Wrapper with `overflow: hidden` and an inline `aspect-ratio` when available.                                                                        |
| `.sm-masonry-image.pending`    | Wrapper while the current source is unsettled. The skeleton runs a `1.5s linear infinite` shimmer and stops on load or error.                       |
| `.sm-masonry-image img`        | Fills the wrapper along both logical axes with `object-fit: cover`, starts at `opacity: 0`, and uses `decoding="async"`.                            |
| `.sm-masonry-image img.loaded` | Successful load sets `opacity: 1` with a `200ms ease` opacity transition. Reduced-motion preferences disable the built-in animation and transition. |

## Core API

### `MasonryEngine` and `createMasonry`

```ts
new MasonryEngine(container: HTMLElement, options?: MasonryOptions)
createMasonry(container: HTMLElement, options?: MasonryOptions): MasonryEngine
```

Both forms attach the engine to an existing grid element, set its mode attributes, and schedule an initial pass. With the bundled stylesheet, give the element `class="sm-masonry"`. The engine selects direct HTML element children in DOM order, optionally filtered by `itemSelector`. Reserve their inline `margin-block-start` for packing.

| Method                               | Behavior                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `layout(): void`                     | Cancels the queued frame, syncs items, and runs the layout immediately.                                       |
| `scheduleLayout(): void`             | Queues one pass per animation frame. Runs immediately if the grid's window lacks `requestAnimationFrame`.     |
| `refresh(): void`                    | Syncs items and schedules layout.                                                                             |
| `getMetrics(): MasonryLayoutMetrics` | Returns a copy of the latest metrics. Before the first pass, both counts are `0`.                             |
| `destroy(): void`                    | Cancels queued layout, disconnects observers, clears engine-managed margins, and removes the mode attributes. |

### `computeMasonryOffsets`

```ts
computeMasonryOffsets(heights: number[], colCount: number, rowGap: number): number[]
```

Pure calculation. Pass border-box heights in DOM order, the integer column count, and the row gap in CSS pixels. Returns one zero or negative block-start offset per input item. An empty input yields an empty array, and one column yields all zeros. See [layout behavior](./behavior.md) for the row simulation.

### Virtualization (`VirtualMasonryController`, `computeVirtualLayout`, `sliceVirtualWindow`, `resolveColumnGeometry`)

```ts
const controller = new VirtualMasonryController();
controller.measure(key, height);
const window = controller.compute(keys, options, viewportTop, viewportHeight);
```

Pure, DOM-free windowing primitives exported from `@blueheartsworkshop/svelte-masonry/core`. `computeVirtualLayout` assigns each item to the shortest column with physical `left`/`top` coordinates (supporting `rtl`), and `sliceVirtualWindow` binary-searches each column in $O(C \log(N/C))$ to return only items intersecting `[viewportTop - overscan, viewportTop + viewportHeight + overscan]` sorted in source index order.

### `ScrollPreserver`

```ts
new ScrollPreserver(container?: HTMLElement | Window | null)
readonly scrollContainer: HTMLElement | Window | null
capture(
  items: readonly HTMLElement[],
  rects?: readonly Pick<DOMRectReadOnly, 'top' | 'bottom'>[]
): Snapshot
restore(snapshot: Snapshot): number
```

Omission or `null` uses the global `window` when available. `capture` chooses an anchor in the scroll viewport and records its relative top and the scroll offset. Supply rectangles in the same order as `items` to reuse existing measurements. Missing rectangles are read from the DOM. `restore` returns the requested signed scroll correction in pixels, or `0` when it skips adjustment. The actual scroll can be clamped by the browser.

### Native detection and lazy observation

| Signature                                                                                    | Behavior                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `detectNativeMasonry(): NativeMasonrySupport`                                                | Checks `CSS.supports('display', 'grid-lanes')` first, then `CSS.supports('grid-template-rows', 'masonry')`. Returns `'none'` if neither is supported or `CSS.supports` is unavailable. |
| `shouldUseNativeMasonry(mode?: NativeMasonryMode): boolean`                                  | Defaults to `'auto'`. Returns true when mode is enabled and detection succeeds.                                                                                                        |
| `observeLazyImage(el: Element, onEnter: () => void, options?: LazyImageOptions): () => void` | Runs `onEnter` once upon intersection and returns a cleanup function for early cancellation. Without `IntersectionObserver`, invokes the callback immediately and returns a no-op.     |

## Exported TypeScript types

Available from both JavaScript entry points via type imports.

| Type                     | Definition                                                                                                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NativeMasonryMode`      | `'auto' \| 'force' \| 'off'`                                                                                                                                                                                                               |
| `NativeMasonrySupport`   | `'grid-lanes' \| 'masonry' \| 'none'`                                                                                                                                                                                                      |
| `ScrollPreserveStrategy` | `'anchor' \| 'none'`                                                                                                                                                                                                                       |
| `MasonryLayoutMetrics`   | `{ columnCount: number; itemCount: number; mode: 'native' \| 'js' }`                                                                                                                                                                       |
| `Snapshot`               | `{ anchor: HTMLElement \| null; beforeTop: number; scrollTop: number }`. The scroll snapshot is exported as `Snapshot`. Use `import type { Snapshot as ScrollSnapshot } from '@blueheartsworkshop/svelte-masonry/core'` for a local alias. |

### `MasonryOptions`

| Field                | Type                                      | Default                                                                          |
| -------------------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| `native?`            | `NativeMasonryMode`                       | `'auto'`                                                                         |
| `preserveScroll?`    | `ScrollPreserveStrategy`                  | `'anchor'`                                                                       |
| `scrollContainer?`   | `HTMLElement \| Window \| null`           | Grid's window in a browser                                                       |
| `itemSelector?`      | `string`                                  | All direct HTML children. A selector can filter those children.                  |
| `observeMutations?`  | `boolean`                                 | `true` when `MutationObserver` is available. Observes direct child-list changes. |
| `observeItemResize?` | `boolean`                                 | `true` when `ResizeObserver` is available. Observes item border boxes.           |
| `onLayout?`          | `(metrics: MasonryLayoutMetrics) => void` | `undefined`                                                                      |

### `LazyImageOptions`

| Field         | Type                          | Default           |
| ------------- | ----------------------------- | ----------------- |
| `root?`       | `Element \| Document \| null` | `null` (viewport) |
| `rootMargin?` | `string`                      | `'0px'`           |
| `threshold?`  | `number \| number[]`          | `0`               |
