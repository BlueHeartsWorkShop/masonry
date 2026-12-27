# Layout behavior

[한국어](./behavior.ko.md) · [← README](../README.md)

The JavaScript fallback uses CSS Grid for column widths and row-major placement, then closes vertical gaps within each column with negative logical margins. The browser handles placement directly when native masonry is active. This page specifies each stage, its limits, and when it runs.

For symptoms and fixes, see [troubleshooting](./troubleshooting.md).

## Modes at a glance

| Mode      | Placement         | Column assignment | Library scroll correction | Selected when                                     |
| --------- | ----------------- | ----------------- | ------------------------- | ------------------------------------------------- |
| `native`  | Browser           | Browser           | None                      | `native` is not `off` and the browser supports it |
| `js`      | Grid plus margins | `i % count`       | `preserveScroll`          | Otherwise                                         |
| `virtual` | Absolute position | Shortest column   | None                      | `virtual` with `items` and an item renderer       |

`virtual` takes precedence over `native`, `preserveScroll`, and `contentVisibility`.

## Layout pipeline

One call to `engine.layout()` runs these steps in order.

| Step       | Kind        | Work                                                                                           |
| ---------- | ----------- | ---------------------------------------------------------------------------------------------- |
| 1. Sync    | DOM         | Cancel any queued frame and collect the items                                                  |
| 2. Read    | Read        | Computed `grid-template-columns` and `row-gap`, inline margins, item rectangles, scroll anchor |
| 3. Compute | Pure        | `computeMasonryOffsets(heights, columnCount, rowGap)`                                          |
| 4. Write   | Write       | Clear margins on removed items, then write changed `margin-block-start` values                 |
| 5. Restore | Read, write | Re-measure the anchor and adjust scroll, only if a margin was written                          |
| 6. Report  | None        | Update metrics and call `onLayout`                                                             |

Items are the direct HTML-namespace children of the grid. `itemSelector` narrows them to the children that match. The column count is the number of computed tracks, at least `1`. An unparsable row gap counts as `0`. Native passes skip rectangles, anchor capture, and computation, and clear inline block-start margins.

## One-pass packing with CSS Grid

![CSS Grid places cards in rows, then negative block-start margins pull each card up into its column](./images/packing-flow-en.svg)

The bundled stylesheet uses `align-self: start` on direct grid children so each card keeps its own height. The fallback assumes normal grid auto-placement with one card per cell, in DOM order. Item `i` therefore stays in column `i % count`. The engine does not move a card to a shorter column.

`computeMasonryOffsets` simulates successive rows in one pass, without touching the DOM.

1. The first row starts at zero. Its height is the maximum first-row card height, starting from zero. Each column bottom starts at its first card's height.
2. Advance the simulated row top by the previous row's height plus the row gap. For each item in the new row, compute `targetTop = columnBottom + rowGap` and `offset = Math.min(0, targetTop - rowTop)`.
3. Update that column's bottom to `targetTop + itemHeight`. The new row's height is the maximum of zero and the row's effective margin-box heights (`itemHeight + offset`). This zero floor lets a row contribute zero height when its cards have been pulled entirely above the row start.

For example, two first-row cards of `200px` and `100px` make the next row start at `216px` with a `16px` row gap. The second row's left card starts at `216px`, and its right card moves to `116px` with `margin-block-start: -100px`.

One column produces all-zero offsets, so previously applied packing margins are cleared. A computed zero is written by clearing the inline property. If the existing inline margin is empty or in pixels, the engine skips the write when it differs from the new offset by less than `0.5px`.

![Animated demo of responsive column count changes and RTL repacking](./images/behavior-responsive-pack.gif)

## Viewport anchor preservation

![A visible card retains its position relative to the scroll viewport after cards above it are repacked](./images/scroll-anchor-en.svg)

In JavaScript mode, `preserveScroll: 'anchor'` is the default.

### Anchor selection

`ScrollPreserver.capture` scans items in DOM order and ignores those outside the viewport (`bottom <= viewportTop` or `top > viewportBottom`).

1. The first item whose top is at or above the viewport's top edge is the anchor.
2. If none crosses the edge, the visible item whose top is closest to it is the anchor.
3. If no item is visible, there is no anchor and nothing is restored.

### Compensation

`restore` computes `delta = anchorTopAfter - anchorTopBefore`, both relative to the viewport. The window adjusts with `scrollBy(0, delta)`; an element adjusts with `scrollTop += delta`. An element's viewport starts at its bounding top plus `clientTop` and extends by `clientHeight`.

No correction happens when any of these holds:

| Condition                      | Reason                             |
| ------------------------------ | ---------------------------------- |
| `scrollTop <= 1` at capture    | A list at the top stays at the top |
| Anchor missing or disconnected | Nothing reliable to measure        |
| `abs(delta) <= 0.5`            | Sub-pixel noise                    |
| The pass wrote no margin       | The restore step is not run        |

### Limits

- The capture happens immediately before the margin writes. The correction covers movement caused by those writes only. A size change or DOM insertion that moved content before the pass is left to browser scroll anchoring.
- The bundled CSS allows browser anchoring on grid children (`overflow-anchor: auto`) and excludes the sentinel (`overflow-anchor: none`).
- Only the block axis is corrected.
- Native and virtual modes have no library correction. `preserveScroll: 'none'` disables it in JavaScript mode.
- Pass the element that actually scrolls as `scrollContainer`. The default is the window.

![Animated demo of scroll anchor preservation when expanding a card above the viewport](./images/behavior-scroll-anchor.gif)

## Native CSS progressive enhancement

![Capability checks prefer Grid Lanes, then legacy CSS masonry, then the JavaScript fallback](./images/progressive-enhancement-en.svg)

Detection runs in this order with `CSS.supports`:

1. `display: grid-lanes`
2. `grid-template-rows: masonry`
3. JavaScript packing (also when `CSS.supports` is unavailable)

| `native`           | Behavior                                                 |
| ------------------ | -------------------------------------------------------- |
| `'auto'` (default) | Use the order above                                      |
| `'force'`          | Identical to `'auto'`, including the JavaScript fallback |
| `'off'`            | CSS Grid with JavaScript packing                         |

The stylesheet mirrors the order with `@supports` rules gated by `data-masonry-native="true"`; the legacy rule applies only when Grid Lanes is unsupported. Components set that attribute in their initial markup, so supporting browsers lay out natively before hydration. When the engine attaches it reports `data-masonry-mode="native"` or `"js"`.

## Dynamic updates

| Change                                   | How it is picked up                                            |
| ---------------------------------------- | -------------------------------------------------------------- |
| Grid resize                              | `ResizeObserver` on the grid (content box)                     |
| Item resize                              | The same observer on each item with `{ box: 'border-box' }`    |
| Direct children added, removed, or moved | `MutationObserver` on the grid's `childList`                   |
| Keyed items change (components)          | The component watches its key list and schedules a pass        |
| Layout props or direction change         | The component schedules a pass even if the grid keeps its size |

The engine does not listen to `window.resize`. For changes outside these signals, such as a CSS-only change that leaves observed boxes unchanged, call `relayout()` on a component or `engine.refresh()` with the core.

## Observer lifecycle

| Observer                          | Created                                        | Scope                                          | Released                      |
| --------------------------------- | ---------------------------------------------- | ---------------------------------------------- | ----------------------------- |
| Engine `ResizeObserver`           | Engine construction                            | Grid and items                                 | Item removal; `destroy()`     |
| Engine `MutationObserver`         | Construction, unless `observeMutations: false` | Grid `childList`, not the subtree              | `destroy()`                   |
| Virtual viewport                  | Virtual mode attach                            | Grid `ResizeObserver`, scroll, window `resize` | Mode change or unmount        |
| Virtual item `ResizeObserver`     | Item mount                                     | One card's border box                          | Item unmount                  |
| Sentinel `IntersectionObserver`   | Handler present, `hasMore`, not `loading`      | Sentinel                                       | Any re-arm trigger or unmount |
| Lazy image `IntersectionObserver` | Image not eager and not yet near               | Shared per root, margin, and thresholds        | After first intersection      |

Engine requests are coalesced into one `requestAnimationFrame` (synchronous if unavailable), so the first pass runs on the frame after construction. `layout()` runs synchronously. `destroy()` cancels the frame, disconnects observers, clears managed margins, and removes `data-masonry-mode` and `data-masonry-native`. Changing `native`, `preserveScroll`, `scrollContainer`, or `observeItemResize` recreates the engine. `observeItemResize: false` stops item observation only; the grid is still observed.

### Lazy images

Components start loading at `rootMargin` `200px 0px` (the core `observeLazyImage` default is `0px`). The observer fires once, then unobserves. Without `IntersectionObserver` the source is set immediately. Components observe against the page viewport, so inside a nested scroll panel the margin does not preload past the panel's clipping edge. Changing the source returns the wrapper to `pending`.

## Virtual mode

### Geometry and placement

- Column count: `floor(columns)` when given, otherwise `max(1, floor((width + columnGap) / (minColumnWidth + columnGap)))`, with `minColumnWidth` defaulting to `16rem`.
- Column width: `(width - columnGap * (count - 1)) / count`.
- Each item, in source order, goes to the currently shortest column. Ties go to the lowest logical index. RTL mirrors the visual column.
- Total height is the tallest column without its trailing row gap.

### Windowing and overscan

The rendered range is `viewportTop - overscan` to `viewportTop + viewportHeight + overscan`, with `overscan` defaulting to `300` pixels. Zero or a negative value means no padding. Each column is binary-searched for its first visible item, and results are returned in source order. Placement itself is recomputed over all items, so its cost grows linearly with the item count.

Viewport metrics are re-read on scroll, window resize, and grid resize, coalesced per frame. Before the first read, the defaults are a `960px` width and a `900px` viewport height, which is also what server rendering uses.

### Height cache

| Rule         | Behavior                                                                        |
| ------------ | ------------------------------------------------------------------------------- |
| Unmeasured   | Uses `estimatedItemHeight`, default `280`                                       |
| Storage      | By item key; kept after the card unmounts                                       |
| Update       | Ignores non-positive values and changes under `0.5px`                           |
| Pruning      | Keys no longer in `items` are removed                                           |
| Width change | Cached values are not invalidated; mounted cards are re-measured by observation |

Keys default to the index, so supply stable keys (`key`, `getKey`, `itemKey`, `keyFn`) before prepending or reordering. Unmounted cards are not in the DOM: they cannot be found or focused, and their local state is lost.

## Pagination sentinel

The sentinel reports that the end is near (`onreachend`, `onReachEnd`, `reachend`, or the `masonry-reachend` event).

| Input             | Effect                                                            |
| ----------------- | ----------------------------------------------------------------- |
| `loading`         | No observer while `true`. The sentinel carries `aria-busy="true"` |
| `hasMore`         | No observer when `false`. Default `true`                          |
| `reachEndMargin`  | `rootMargin`, default `200px 0px`                                 |
| `scrollContainer` | An element becomes the observer root; otherwise the viewport      |

The callback fires once per entry into view. The observer is re-created when `loading`, `hasMore`, the margin, the scroll container, or the length of `items` changes, and a sentinel that is still visible then fires again. Bind `loading` synchronously and set `hasMore` to `false` at the end, or requests repeat. When you render children instead of `items`, appending alone does not re-arm the observer in React, Vue, or Svelte; toggle `loading`.

React, Vue, and Svelte render the sentinel only with a reach-end handler or sentinel content. `<bh-masonry>` always renders it. Without `IntersectionObserver` the callback never fires. `aria-busy` announces nothing by itself; add a `role="status"` message.

## RTL and server rendering

Set `dir="rtl"` on the gallery or inherit it from an ancestor. CSS Grid begins placement at the inline start, so the first column is on the right. The fallback keeps DOM order and applies `margin-block-start` on the block axis.

![Playground in RTL mode with the first card in the rightmost column](./images/playground-rtl.png)

React, Vue, and Svelte can render on the server. Importing the core requires no browser globals. The server renders grid markup and reserved image ratios. Eager images include their sources; lazy images receive them on the client. Effects and observers start after mount, and unsupported browser APIs are guarded. JavaScript packing applies only after mount. Create a standalone engine once an HTML grid element exists in the browser.

See [troubleshooting](./troubleshooting.md), [API reference](./api.md), [theming](./theming.md), [customizing](./customizing.md), and [rendering performance](./performance.md).
