# Troubleshooting & operations manual

[한국어](./troubleshooting.ko.md) · [← README](../README.md)

Use this manual to choose a rendering mode, diagnose a fault, and check accessibility and security constraints. For an active fault, go to the [quick reference](#failure-modes--quick-reference-qrh). Prop names below are the camelCase form used by React, Vue, and Svelte. Web Components use kebab-case attributes (`content-visibility`, `estimated-item-height`), and `items`, `keyFn`, `renderItem`, and `scrollContainer` are JavaScript properties.

## Mode decision matrix

### Rendering mode

The item counts are starting points, not limits enforced by the library. Profile with your real cards on your target devices.

| Criterion          | Standard (default)                        | `contentVisibility` (`deferOffscreen`)             | `virtual`                                                     |
| ------------------ | ----------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------- |
| Item count         | Up to low hundreds                        | Hundreds                                           | Hundreds to thousands, or unbounded feeds                     |
| Height variability | Any                                       | Any, best when close to the estimate               | Any, but a wrong estimate moves the scrollbar                 |
| DOM size           | All items                                 | All items; off-screen layout and paint are skipped | Viewport plus `overscan` only                                 |
| Column assignment  | `i % count` (JS) or browser (native)      | Same as Standard                                   | Shortest column                                               |
| Scroll anchoring   | `preserveScroll` (JS) or browser (native) | Same as Standard                                   | `preserveScroll` has no effect                                |
| Requirements       | None                                      | None                                               | `items` plus an item renderer                                 |
| Off-screen content | In the DOM                                | In the DOM                                         | Not mounted: not findable, not focusable, local state is lost |

- There is no prop named `deferOffscreen`. Off-screen deferral is enabled with `contentVisibility` (`true` or `'auto'`).
- `virtual` takes precedence: when it is active, `contentVisibility` and `native` are ignored.
- With JavaScript packing, `contentVisibility` makes the engine measure placeholder heights for cards that have not rendered yet. Cards repack when they render. Set `estimatedItemHeight` or `intrinsicSize` close to the real height.

### `native`

| Value              | Behavior                                                                        | Select when                                                 |
| ------------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `'auto'` (default) | Grid Lanes, then CSS masonry, otherwise JavaScript packing                      | Placement may differ between browsers                       |
| `'force'`          | **Identical to `'auto'`**, including the JavaScript fallback. It forces nothing | Do not rely on it to require native layout                  |
| `'off'`            | Always CSS Grid with JavaScript packing                                         | You need the same column assignment and behavior everywhere |

### `preserveScroll`

| Value                | Behavior                                                               | Select when                                         |
| -------------------- | ---------------------------------------------------------------------- | --------------------------------------------------- |
| `'anchor'` (default) | Keeps a visible card in place while the JavaScript engine repacks      | Cards load or expand above the viewport             |
| `'none'`             | No correction by the library. Browser scroll anchoring may still apply | Your application or router owns the scroll position |

There is no `'top'` value. To return to the top after replacing the data (for example, a new filter), call `scrollTo({ top: 0 })` on your scroll container. `preserveScroll` affects only JavaScript packing; native and virtual modes do not use it.

## Failure modes & quick reference (QRH)

To force a repack, call `relayout()` on the component (Svelte `bind:this`, React `ref`, Vue template ref, Web Component element) or `engine.refresh()` with the core.

| Symptom                                                                     | Root cause                                                                                                                                                   | Immediate fix                                                                                                                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cards overlap                                                               | Custom CSS breaks one-card-per-cell placement (`grid-column: span`, `grid-auto-flow: dense`, explicit placement), or sets block margins on direct grid items | Remove those rules from direct items. Style an inner element instead                                                                                     |
| Cards overlap or leave gaps after a size change                             | `observeItemResize` is `false`, or a CSS transform distorts the measured rectangle                                                                           | Re-enable observation, move transforms to an inner element, then call `relayout()`                                                                       |
| Layout broken with core only                                                | Stylesheet or class missing                                                                                                                                  | Import `@blueheartsworkshop/masonry/styles.css` and use `bh-masonry-wrapper` > `bh-masonry`                                                              |
| Page jumps as images load (CLS)                                             | No reserved image space                                                                                                                                      | Pass `width` and `height`, or `aspectRatio` (`aspect-ratio` attribute on `<bh-masonry-image>`). Use `eager` for above-the-fold images                    |
| Server-rendered cards move once after load                                  | JavaScript packing runs only after mount                                                                                                                     | Expected in the JavaScript path. Reserve image space; keep `native="auto"`                                                                               |
| Broken image shows a blank box and no `alt` text                            | The image stays at `opacity: 0` unless it loads                                                                                                              | Handle `onError` / `onerror` / `@error` / `image-error` and render a fallback                                                                            |
| Infinite scroll requests the same page repeatedly                           | `loading` is not bound                                                                                                                                       | Set `loading` to `true` synchronously when the request starts and `false` when it ends. On `<bh-masonry>`, remove the attribute or set `loading="false"` |
| Requests continue after the last page or after errors                       | Sentinel is still visible and is re-armed when `loading` returns to `false`                                                                                  | Set `hasMore` to `false` at the end. On errors, keep it `false` until the user retries                                                                   |
| Virtual mode: height or scrollbar jumps                                     | `estimatedItemHeight` is far from real heights, content changes size late, or column width changed and cached heights are stale                              | Set the estimate near the median card height, reserve media space, raise `overscan`                                                                      |
| Virtual mode: cards take another card's height after prepend or reorder     | Keys default to the index                                                                                                                                    | Supply a stable unique `key` (Svelte), `getKey` (React), `itemKey` (Vue), or `keyFn` (WC)                                                                |
| Virtual mode: wrong column count                                            | `minColumnWidth` in a unit other than `px` or `rem` is read as pixels; `--masonry-min-col-width` set only in CSS is ignored                                  | Pass `minColumnWidth` in `px` or `rem` as a prop, or set `columns`                                                                                       |
| Nested scroll panel: `reachend` fires late, or virtualization never updates | The window is assumed to be the scroller                                                                                                                     | Pass the scrolling element as `scrollContainer`. There is no `scrollTarget` option                                                                       |
| `scrollContainer` passed but still ignored                                  | A non-reactive ref was `null` at first render                                                                                                                | Hold the element in reactive state (React `useState` callback ref, Vue `shallowRef`, Svelte `$state`)                                                    |
| Next.js App Router: hooks or function-prop errors                           | The React package ships without a `"use client"` directive                                                                                                   | Import `Masonry` inside your own `"use client"` file, and define `renderItem`, `getKey`, and callbacks there                                             |
| Nuxt 3 SSR: unknown file extension `.css`                                   | Node loads the package's CSS import without the bundler                                                                                                      | Add `@blueheartsworkshop/masonry` and `@blueheartsworkshop/masonry-vue` to `build.transpile`                                                             |
| SvelteKit: hydration mismatch or `window` errors                            | Server and client render different data, or application code reads browser globals                                                                           | Render the same `items` on both sides. Create standalone engines in `onMount` or `$effect`                                                               |
| Framework hydration mismatch around `<bh-masonry>`                          | The element was upgraded before hydration and moved its children into its own wrapper                                                                        | Import `@blueheartsworkshop/masonry-wc` after hydration, on the client only                                                                              |
| Web Component tags stay inert in production                                 | Only types were imported, so the import was erased                                                                                                           | Add `import "@blueheartsworkshop/masonry-wc";`                                                                                                           |
| Duplicate `customElements.define` or wrong element version                  | `registerMasonryElements()` skips tags already defined, so the first copy or a foreign element with the same name wins                                       | Ship a single copy (`pnpm why @blueheartsworkshop/masonry-wc`); do not define `bh-masonry` yourself                                                      |
| Styles missing under a strict CSP                                           | Inline style attributes or injected `<style>` elements are blocked                                                                                           | See [security notes](#security--csp-notes)                                                                                                               |

## Accessibility & keyboard contract

| Area                      | Contract                                                                                                                                                    | Your responsibility                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Tab and reading order     | Follows DOM order. CSS `order` and DOM reordering are not used                                                                                              | Order `items` by meaning                                                                             |
| JavaScript mode placement | Item `i` is in column `i % count`, so order runs across rows. Packing can put the next card higher on screen than expected                                  | Keep a visible focus indicator                                                                       |
| Native mode placement     | The browser chooses the column; DOM order is unchanged                                                                                                      | Test keyboard order in your target browsers                                                          |
| Virtual mode              | Shortest-column placement. Only mounted cards are reachable, and a focused card that leaves the window is removed with its focus                            | Do not virtualize content that must be fully searchable or keep focus or form state outside the card |
| Loading state             | `.bh-masonry-sentinel` has `aria-busy="true"` while `loading`. React, Vue, and Svelte render the sentinel only with a reach-end handler or sentinel content | `aria-busy` announces nothing by itself. Add a `role="status"` message for loading and end of list   |
| Reduced motion            | `prefers-reduced-motion: reduce` disables the image shimmer and fade transition                                                                             | Apply the same rule to your own animations                                                           |
| Image text                | `alt` is a required prop on `<MasonryImage>`. Use `alt=""` only for decorative images. `<bh-masonry-image>` without `alt` defaults to `""`                  | Always set `alt` on informative Web Component images                                                 |

## Security & CSP notes

The library changes these inline styles at runtime:

| Style                              | Where          | When                                                    |
| ---------------------------------- | -------------- | ------------------------------------------------------- |
| `margin-block-start`               | Grid items     | JavaScript packing                                      |
| `--masonry-*`                      | Grid           | Layout props are set, or `contentVisibility` is enabled |
| `aspect-ratio`                     | Image wrapper  | Dimensions or a ratio are supplied                      |
| `block-size`, `width`, `transform` | Grid and items | Virtual mode                                            |

- **Client-side writes** through the CSSOM (`element.style`) are generally not restricted by CSP `style-src`.
- **Server-rendered HTML** from React, Vue, or Svelte can contain `style="..."` attributes. A policy without `'unsafe-inline'` for style attributes blocks them, and hydration does not necessarily apply them again. Nonces and hashes of `<style>` elements do not cover attributes.
- The narrowest allowance is `style-src-attr 'unsafe-inline'`, keeping `style-src-elem` strict. If your policy forbids it, render the gallery on the client only.
- Serve the stylesheet as a file from an allowed origin. Development servers that inject `<style>` elements need their own nonce or development policy.
- Verify with `Content-Security-Policy-Report-Only` before enforcing. Test each framework path you ship.
- The library does not sanitize your content. A Web Component `renderItem` that returns a string is inserted as text; if you build nodes with `innerHTML`, sanitize the input yourself.

## Migration from svelte-masonry

Applies to `@blueheartsworkshop/svelte-masonry` and `@blueheart0/svelte-masonry`.

- [ ] Remove the old package and install the new one: `pnpm remove <old-package> && pnpm add @blueheartsworkshop/masonry-svelte`.
- [ ] Change component imports to `@blueheartsworkshop/masonry-svelte`. Svelte 5 is required.
- [ ] Change core-only imports (such as an old `/core` subpath) to `@blueheartsworkshop/masonry`. Add it as a direct dependency.
- [ ] Change stylesheet imports to `@blueheartsworkshop/masonry-svelte/styles.css`.
- [ ] Rename selectors from the `sm-` prefix to `bh-`:

| Before                 | After                  |
| ---------------------- | ---------------------- |
| `.sm-masonry-wrapper`  | `.bh-masonry-wrapper`  |
| `.sm-masonry`          | `.bh-masonry`          |
| `.sm-masonry-item`     | `.bh-masonry-item`     |
| `.sm-masonry-sentinel` | `.bh-masonry-sentinel` |
| `.sm-masonry-image`    | `.bh-masonry-image`    |

- [ ] Search styles, tests, and end-to-end selectors: `rg 'sm-masonry|svelte-masonry'`.
- [ ] Keep `--masonry-*` custom properties and `data-masonry-*` attributes; their prefix does not change.
- [ ] Check props and callbacks against the [API reference](./api.md) and run `pnpm exec svelte-check`.
- [ ] Verify column layout, scroll position, infinite loading, RTL, and SSR in a browser.
