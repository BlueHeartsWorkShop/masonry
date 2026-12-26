# Layout behavior

[한국어](./behavior.ko.md) · [← README](../README.md)

The JavaScript fallback uses CSS Grid for column widths and row-major placement, then closes vertical gaps within each column with negative logical margins. The browser handles placement directly when native masonry is active.

## One-pass packing with CSS Grid

![CSS Grid places cards in rows, then negative block-start margins pull each card up into its column](./images/packing-flow-en.svg)

The bundled stylesheet uses `align-self: start` on direct grid children so each card keeps its own height. The fallback assumes normal grid auto-placement with one card per cell, in DOM order. It keeps each card in the column assigned by that order.

The engine reads the computed column tracks, row gap, and each selected item's border-box height. `computeMasonryOffsets` then simulates successive rows in one pass.

1. The first row starts at zero. Its height is the maximum first-row card height, starting from zero. Each column bottom starts at its first card's height.
2. Advance the simulated row top by the previous row's height plus the row gap. For each item in the new row, compute `targetTop = columnBottom + rowGap` and `offset = Math.min(0, targetTop - rowTop)`.
3. Update that column's bottom to `targetTop + itemHeight`. The new row's height is the maximum of zero and the row's effective margin-box heights (`itemHeight + offset`). This zero floor lets a row contribute zero height when its cards have been pulled entirely above the row start.

For example, two first-row cards of `200px` and `100px` make the next row start at `216px` with a `16px` row gap. The second row's left card starts at `216px`, and its right card moves to `116px` with `margin-block-start: -100px`.

The engine writes only the final offsets. One column produces all-zero offsets, so previously applied packing margins are cleared when necessary. A computed zero is written by clearing the inline property. If the existing margin is empty or in pixels, the engine skips the write when its difference from the new offset is strictly less than `0.5px`, including on a return to zero.

![Animated demo of responsive column count changes and RTL repacking](./images/behavior-responsive-pack.gif)

## Viewport anchor preservation

![A visible card retains its position relative to the scroll viewport after cards above it are repacked](./images/scroll-anchor-en.svg)

In JavaScript mode, `preserveScroll: 'anchor'` is the default. `ScrollPreserver.capture` reuses the rectangles from the measurement phase just before the packing writes. It selects the first item in DOM order that crosses the viewport's top edge. If none crosses, it selects the visible item whose top is closest to that edge.

After a pass that writes margins, `restore` measures the same anchor and requests a scroll adjustment equal to the change in its viewport-relative top. The window adjusts via `scrollBy(0, delta)`. A nested scroll element adjusts via `scrollTop += delta`. Restoration skips snapshots with `scrollTop <= 1`, disconnected or missing anchors, missing scroll containers, and shifts of at most `0.5px`. It compensates for movement during the packing pass from the position captured at its start.

By default the page window is the scroll target. Pass the actual scrolling element via `scrollContainer` for a nested panel. The element's viewport begins at its bounding rectangle's top plus `clientTop` and extends by `clientHeight`. The bundled CSS permits browser anchoring on grid items with `overflow-anchor: auto` and excludes the end sentinel with `overflow-anchor: none`. Native mode leaves scroll anchoring to the browser. Setting `preserveScroll: 'none'` disables the JavaScript correction.

![Animated demo of scroll anchor preservation when expanding a card above the viewport](./images/behavior-scroll-anchor.gif)

## Native CSS progressive enhancement

![Capability checks prefer Grid Lanes, then legacy CSS masonry, then the JavaScript fallback](./images/progressive-enhancement-en.svg)

| `native`           | Behavior                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `'auto'` (default) | Prefer `display: grid-lanes`, then try `grid-template-rows: masonry`. Use the JavaScript fallback when both checks fail. |
| `'force'`          | Uses the same support checks and fallback as `'auto'`.                                                                   |
| `'off'`            | Uses CSS Grid with JavaScript packing.                                                                                   |

The engine tests support with `CSS.supports`. The bundled stylesheet mirrors the preference order with `@supports` rules gated by `data-masonry-native="true"`. The component can opt into those CSS rules in its initial markup. When the engine attaches, it reports the selected path as `data-masonry-mode="native"` or `data-masonry-mode="js"`. Native passes still report layout metrics and clear inline block-start margins on the selected children.

## Dynamic updates

| Change                                   | How it is picked up                                                                                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grid resize                              | `ResizeObserver` observes the grid with the default box (content box).                                                                                    |
| Item resize                              | The same `ResizeObserver` observes each direct item with `{ box: 'border-box' }` by default. This catches size changes from images and expanding content. |
| Direct children added, removed, or moved | `MutationObserver` watches `childList` on the grid and refreshes the item list. Core callers can disable it with `observeMutations: false`.               |
| Keyed Svelte items change                | The component derives the ordered list of keys and compares length and corresponding keys with `Object.is`. A changed signature schedules layout.         |
| Layout styling props or direction change | The component schedules a pass when its track, width, gap, or direction inputs change, even if the grid keeps the same outer size.                        |

The observers and effects share the engine's frame queue. The engine uses neither a `window.resize` listener nor a deep equality helper such as `lodash.isEqual`. Use `relayout()` or `engine.refresh()` for changes outside those signals, including CSS-only changes that leave the observed boxes at the same size.

## RTL and server rendering

Set `dir="rtl"` on `Masonry` or inherit it from an ancestor. CSS Grid begins placement at the inline start, so the first column is on the right in RTL. The fallback retains the DOM sequence and applies `margin-block-start` along the logical block axis. The same layout code works for both inline directions.

![Playground in RTL mode with the first card in the rightmost column](./images/playground-rtl.png)

SvelteKit can render both components on the server. On import, the core entry point requires no browser globals. The server renders the grid markup and any reserved image ratio. Eager images include their sources in that HTML, while lazy images receive sources after client-side observation. Browser-only effects start after mount, and unsupported browser APIs are guarded. Without `IntersectionObserver`, lazy images set their sources on mount. The end sentinel waits for an available observer. Create a standalone engine only once an HTML grid element is available in the browser.

See [API reference](./api.md), [customizing](./customizing.md), and [rendering performance](./performance.md).
