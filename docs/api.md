# API reference

[한국어](./api.ko.md) · [← README](../README.md)

## Entry points

| Package                              | Root exports                                                                                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@blueheartsworkshop/masonry`        | All runtime functions, classes, and types in [Core API](#core-api). Import the stylesheet explicitly when using core directly.                       |
| `@blueheartsworkshop/masonry-react`  | All core exports, `Masonry`, `MasonryImage`, and the types `MasonryProps<T>`, `MasonryHandle`, `MasonryImageProps`. React and React DOM 18 or 19.    |
| `@blueheartsworkshop/masonry-vue`    | All core exports, `Masonry` (`BhMasonry`) and `MasonryImage` (`BhMasonryImage`). Vue 3.5+. Props, slots, and emits are typed on the components.      |
| `@blueheartsworkshop/masonry-svelte` | All core exports plus the generic `Masonry` and `MasonryImage` components. Svelte 5. Props and snippets are typed on the components.                 |
| `@blueheartsworkshop/masonry-wc`     | All core exports, `BhMasonryElement<T = unknown>`, `BhMasonryImageElement`, and `registerMasonryElements`. Importing the root attempts registration. |

Every package exposes the shared CSS at its `/styles.css` subpath. Both framework components and the WC entry point import the stylesheet. Core imports and pure calculations are server-safe. Framework DOM observers and layout callbacks start after mount. Use a bundler or SSR pipeline that handles CSS imports. Framework SSR can emit a virtual slice using initial geometry and native CSS markers for eligible nonvirtual grids. Custom-element registration is guarded on the server, and the elements build their internal DOM on connection in the browser.

## `<Masonry>`

### Shared props

All entries are optional. Types show the supplied value. `undefined` means the prop has no explicit default unless an effective fallback is listed. Vue templates also accept the kebab-case forms of camelCase prop names.

| Prop                  | Type                            | Default                              | Behavior and limits                                                                                                                                                                                                                                        |
| --------------------- | ------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`             | `number`                        | `undefined`                          | Finite values ≥ 1 are floored. CSS uses `repeat(n, minmax(0, 1fr))`. Virtual layout fixes the column count. Other values select fluid columns.                                                                                                             |
| `minColumnWidth`      | `string`                        | `undefined`                          | CSS track minimum defaults to `16rem` and is capped at the grid width by the default template. Virtual parsing uses the explicit prop or 16 times the root font size.                                                                                      |
| `gap`                 | `string`                        | `undefined`                          | Shared CSS gap fallback (`1rem`). In virtual mode an axis-specific prop wins, then `gap`, then the axis's computed CSS gap.                                                                                                                                |
| `rowGap`              | `string`                        | `undefined`                          | Block-axis gap. Falls back through the shared gap.                                                                                                                                                                                                         |
| `columnGap`           | `string`                        | `undefined`                          | Inline-axis gap. Falls back through the shared gap.                                                                                                                                                                                                        |
| `native`              | `NativeMasonryMode`             | `"auto"`                             | `"auto"` and `"force"` both prefer supported native CSS and fall back to JS. `"off"` selects JS. Virtual mode bypasses detection and the engine.                                                                                                           |
| `preserveScroll`      | `ScrollPreserveStrategy`        | `"anchor"`                           | JS packing can compensate for margin changes using a visible anchor. `"none"` disables library compensation. Native and virtual modes have no library scroll correction.                                                                                   |
| `scrollContainer`     | `HTMLElement \| Window \| null` | `undefined`                          | Scroll anchor target, virtual scroll listener target, and end sentinel root when it is an element. Omission or `null` uses the grid's window and a viewport intersection root. Virtual window geometry uses the grid's owner window for any window target. |
| `observeItemResize`   | `boolean`                       | React/Svelte `undefined`, Vue `true` | Effectively enabled unless `false`. Tracks direct-item border boxes when `ResizeObserver` exists. The grid itself is still observed, and virtual item measurement is independent of this prop.                                                             |
| `dir`                 | `"ltr" \| "rtl" \| "auto"`      | `undefined`                          | Sets HTML direction on the wrapper. Omission inherits direction. Virtual geometry uses computed direction for `"auto"` or omission, mirrors physical positions, and preserves source order.                                                                |
| `reachEndMargin`      | `string`                        | `"200px 0px"`                        | Intersection root margin. See [sentinel options](#sentinel-observation).                                                                                                                                                                                   |
| `loading`             | `boolean`                       | `false`                              | Disables end observation and sets `aria-busy="true"` on an existing sentinel.                                                                                                                                                                              |
| `hasMore`             | `boolean`                       | `true`                               | `false` disables end observation. Sentinel content remains rendered when supplied.                                                                                                                                                                         |
| `virtual`             | `boolean`                       | `false`                              | Requires both `items` and an item renderer. Mounts only the windowed items. Takes precedence over native masonry and `contentVisibility`. Without the data/renderer pair, normal rendering applies.                                                        |
| `overscan`            | `number`                        | `300`                                | Extra CSS pixels above and below the virtual viewport. A nonpositive or nonfinite value becomes zero.                                                                                                                                                      |
| `estimatedItemHeight` | `number`                        | `280`                                | Virtual estimate in CSS pixels. Nonpositive or nonfinite values use `280` in virtual calculations. The intrinsic-size string uses the supplied value directly.                                                                                             |
| `contentVisibility`   | `boolean \| "auto"`             | `false`                              | `true` and `"auto"` enable CSS containment on direct children in either nonvirtual mode. All children remain mounted.                                                                                                                                      |
| `intrinsicSize`       | `string`                        | `undefined`                          | With containment enabled, the effective default is `auto none auto <estimatedItemHeight>px` (`auto none auto 280px` by default). Pass a valid CSS `contain-intrinsic-size` value. The prop is ignored while containment is disabled.                       |

Use valid CSS track/gap values for CSS layout. For matching virtual geometry use `px` or `rem` for minimum widths and gaps. Virtual parsing performs numeric-prefix parsing, so values such as `50%` or `2em` are treated as 50 or 2 pixels and expressions such as `calc(...)` fall back. See [viewport measurement](#virtual-viewport-and-item-observation) and [troubleshooting](./troubleshooting.md).

### Data, content, and events

All entries below default to `undefined` or an absent slot. The key falls back to the zero-based index if the callback is omitted or returns a nullish value. Keys must be stable and unique, including across changes to the visible window. The same keys identify virtual height measurements. Data rendering wins when `items` and the item renderer both exist, including with an empty array. Otherwise, use direct HTML card elements as children. The engine ignores text and direct SVG nodes.

| Role            | React                                                      | Vue                                                                 | Svelte                                               |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------- |
| Data            | `items?: readonly T[]`                                     | `items?: readonly unknown[]`                                        | `items?: T[]`                                        |
| Key             | `getKey?: (item: T, index: number) => string \| number`    | `itemKey?: (item: unknown, index: number) => string \| number`      | `key?: (item: T, index: number) => string \| number` |
| Item renderer   | `renderItem?: (item: T, index: number) => React.ReactNode` | `item?: Slot<{ item: unknown; index: number }>`                     | `item?: Snippet<[T, number]>`                        |
| Direct children | `children?: React.ReactNode`                               | `default?: Slot`                                                    | `children?: Snippet`                                 |
| End content     | `sentinel?: React.ReactNode`                               | `sentinel?: Slot`                                                   | `sentinel?: Snippet`                                 |
| Wrapper class   | `className?: string`                                       | `class` via Vue attribute fallthrough (`HTMLAttributes["class"]`)   | `class?: string`                                     |
| Layout          | `onLayout?: (metrics: MasonryLayoutMetrics) => void`       | `layout` event with one `MasonryLayoutMetrics` argument (`@layout`) | `onlayout?: (metrics: MasonryLayoutMetrics) => void` |
| Reach end       | `onReachEnd?: () => void`                                  | `reachend` event with zero arguments (`@reachend`)                  | `onreachend?: () => void`                            |

React's `Masonry<T>` accepts `MasonryProps<T> & React.RefAttributes<MasonryHandle>` and returns `React.ReactElement`. React and Svelte accept the props listed here. Vue also forwards undeclared attributes such as `class`, `style`, and `id` to its root wrapper under standard Vue fallthrough rules.

The sentinel is rendered after the grid when end content or a reach-end listener is provided. React treats `null`, `undefined`, and `false` as absent sentinel content. Observation requires a listener, `hasMore`, `!loading`, and `IntersectionObserver`. An observer fires once per intersecting period. Frameworks also recreate the observer on relevant option changes or item count changes, so appending or clearing `loading` can trigger another callback while still intersecting. Loading state and pagination belong to the caller.

Layout notifications report a snapshot after an engine pass or a virtual layout update. Several updates can occur for a single render as the viewport and item heights become known. Initial virtual geometry uses width `960px`, viewport top `0px`, and viewport height `900px`. Vue and Svelte initially use gaps of `16px`, a minimum width of `256px`, and LTR. React initially resolves those values from props using a `16px` root font size and `dir === "rtl"`. After mount, actual measurements can change the visible slice.

### Component handle

`relayout(): void` takes no arguments. Call it via a React ref typed as `MasonryHandle`, Vue's exposed template ref, or Svelte `bind:this`. In nonvirtual mode it refreshes direct items and schedules the engine. In virtual mode it rereads viewport metrics using the last width as fallback and requests recomputation. It has no effect when neither the grid for virtual mode nor an engine is available. Component teardown releases its observers and destroys its engine.

## `<MasonryImage>`

### Props and events

React exports `MasonryImageProps` and types the function as `MasonryImage(props: MasonryImageProps): React.JSX.Element`. Svelte and Vue infer their respective component contracts. All entries are optional except `src` and `alt`.

| Prop or event                                     | Type                                                                                                   | Default       | Behavior and limits                                                                                                                                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src`                                             | `string`                                                                                               | Required      | Image URL passed to the browser when eager or activated. An invalid or unavailable image can trigger the error callback.                                                                                                             |
| `alt`                                             | `string`                                                                                               | Required      | Alternative text. Use `""` for a decorative image.                                                                                                                                                                                   |
| `width`, `height`                                 | `number` each                                                                                          | `undefined`   | Forwarded as HTML image dimensions in CSS pixels. Use positive integers. If both values are truthy they supply the fallback wrapper aspect ratio. Zero suppresses ratio derivation and the library does not validate the dimensions. |
| `aspectRatio`                                     | `string`                                                                                               | `undefined`   | Inline wrapper CSS aspect ratio. Takes precedence over derivation, including when an empty or invalid string is supplied. Example `"16 / 9"`.                                                                                        |
| `eager`                                           | `boolean`                                                                                              | `false`       | Renders sources immediately and sets `loading="eager"`. Otherwise uses `loading="lazy"` and waits for intersection before assigning sources.                                                                                         |
| React `fetchPriority`, Vue/Svelte `fetchpriority` | `"high" \| "low" \| "auto"`                                                                            | `undefined`   | Browser fetch hint. React 18 renders the lowercase attribute and React 19 uses the JSX property.                                                                                                                                     |
| `rootMargin`                                      | `string`                                                                                               | `"200px 0px"` | Viewport intersection margin for lazy activation. See [lazy observer options](#lazyimageoptions).                                                                                                                                    |
| `sizes`                                           | `string`                                                                                               | `undefined`   | Browser responsive source-size list, emitted even before activation.                                                                                                                                                                 |
| React `srcSet`, Vue/Svelte `srcset`               | `string`                                                                                               | `undefined`   | Browser responsive source candidates, assigned with `src` when active.                                                                                                                                                               |
| Wrapper class                                     | React `className?: string`, Svelte `class?: string`, Vue class fallthrough (`HTMLAttributes["class"]`) | `undefined`   | Adds classes to `.bh-masonry-image`. Vue also forwards other undeclared attributes to the wrapper by standard fallthrough.                                                                                                           |
| Success                                           | React `onLoad?: () => void`, Svelte `onload?: () => void`, Vue `load` event                            | `undefined`   | No arguments. Includes a completed cached image when `complete` and `naturalWidth > 0` are detected.                                                                                                                                 |
| Failure                                           | React `onError?: () => void`, Svelte `onerror?: () => void`, Vue `error` event                         | `undefined`   | No arguments. Reports an error from the current image and ends the pending state without automatically retrying.                                                                                                                     |

Changing `src`, `srcset`/`srcSet`, or `sizes` replaces the inner image and resets its load state. Once a wrapper has entered range it stays activated across source changes. Events from replaced nodes and duplicate results for the current source are ignored. Lazy SSR leaves `src` and `srcset` out of the inner image. After mount, if `IntersectionObserver` is unavailable, the observer helper activates the source immediately. See [image troubleshooting](./troubleshooting.md).

## Custom elements

### Registration and lifecycle

`registerMasonryElements(): void` takes no arguments. It defines `bh-masonry` and `bh-masonry-image` in the global registry if each name is free. It is safe to repeat and does nothing when `customElements` is unavailable. Existing registrations take precedence. The package augments `HTMLElementTagNameMap` with `"bh-masonry": BhMasonryElement` and `"bh-masonry-image": BhMasonryImageElement`.

Both classes expose the following custom-element hooks in addition to inherited `HTMLElement` members.

| Hook                                                                                            | Behavior                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `static readonly observedAttributes: string[]`                                                  | Lists all observed attributes in the corresponding table below.                                                                                                                                                                                                                       |
| `connectedCallback(): void`                                                                     | Initializes or reuses the light DOM. The grid collects host children, attaches observation and lays out. The image syncs attributes, attaches listeners, and starts eager loading or lazy observation as applicable.                                                                  |
| `disconnectedCallback(): void`                                                                  | The grid tears down its engine, observers, and virtual listeners. The image cancels lazy observation and detaches load/error handlers. Both retain their internal DOM for reconnection.                                                                                               |
| `attributeChangedCallback(name: string, previous: string \| null, value: string \| null): void` | Equal values are ignored. The connected grid updates sentinel settings immediately or queues layout, rebuilding the engine or virtual observer as applicable. The image records source changes even when disconnected and updates immediately when connected. `null` denotes absence. |

### `<bh-masonry>`

#### Grid attributes

All values arrive as `string \| null` via `getAttribute`. Numeric attributes use `Number` for nonblank values and treat nonfinite results as absent. For flags, absence uses the listed default and the exact string `"false"` disables the flag. Any other present value, including `""` or `"0"`, enables it. `content-visibility` uses its own rule.

| Attribute                      | Parsed value or syntax                | Effective default and behavior                                                                                                                        |
| ------------------------------ | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`                      | `number \| undefined`                 | `undefined` gives fluid columns. Finite values ≥ 1 are floored.                                                                                       |
| `min-column-width`             | CSS track minimum                     | Absent uses CSS `16rem` or the virtual minimum of 16 times the root font size.                                                                        |
| `gap`, `row-gap`, `column-gap` | CSS gap strings                       | Absent uses CSS fallback or the virtual gap resolution described under shared props.                                                                  |
| `dir`                          | `"ltr" \| "rtl" \| "auto"`            | Absent or unknown values leave the wrapper without its own `dir`. HTML direction may still inherit from the host or ancestors.                        |
| `native`                       | `NativeMasonryMode`                   | `"auto"` for absence or any value other than `"force"` or `"off"`. Virtual mode overrides it.                                                         |
| `preserve-scroll`              | `ScrollPreserveStrategy`              | `"anchor"` unless exactly `"none"`. Used by JS packing.                                                                                               |
| `observe-item-resize`          | Boolean flag                          | `true`. Controls engine item observation.                                                                                                             |
| `reach-end-margin`             | Intersection root margin string       | `"200px 0px"`.                                                                                                                                        |
| `loading`, `has-more`          | Boolean flags                         | `false`, `true`, respectively. Control sentinel observation. `loading` sets `aria-busy="true"`.                                                       |
| `virtual`                      | Boolean flag                          | `false`. Requires the `items` and `renderItem` properties.                                                                                            |
| `overscan`                     | `number \| undefined`                 | `300px` if absent or invalid. Finite values ≤ 0 give zero.                                                                                            |
| `estimated-item-height`        | `number \| undefined`                 | `280px` if absent or invalid. Finite nonpositive values fall back to `280` for virtual calculations and are interpolated as supplied for containment. |
| `content-visibility`           | `""`, `"true"`, or `"auto"` to enable | Disabled by absence, other values, or active virtualization.                                                                                          |
| `intrinsic-size`               | CSS `contain-intrinsic-size` string   | Defaults to `auto none auto <estimated-item-height>px` using the effective numeric attribute value. Used only with containment enabled.               |

#### Properties, method, and events

| Member             | Type                                                                             | Default and behavior                                                                                                                                                                                                                                                        |
| ------------------ | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`            | `readonly T[] \| undefined`                                                      | `undefined`. Assignment queues an update and a length change rearms the sentinel when connected. Reassign or call `relayout()` after an in-place mutation to update layout.                                                                                                 |
| `keyFn`            | `((item: T, index: number) => string \| number) \| undefined`                    | `undefined`. A nullish key falls back to the zero-based index. Changing the function clears cached heights and restarts measurements on the next virtual pass. Use unique stable keys.                                                                                      |
| `renderItem`       | `((item: T, index: number) => Node \| string \| null \| undefined) \| undefined` | `undefined`. A changed renderer clears cached heights and restarts measurements. A returned node is moved into the wrapper. Strings are inserted as text. Nullish output becomes empty text. Existing keyed content rerenders on item identity, index, or renderer changes. |
| `scrollContainer`  | `HTMLElement \| Window \| null \| undefined`                                     | `undefined`. As with the shared prop, an element changes scrolling and intersection roots. Changing the property rearms the sentinel and resets the engine and virtual viewport observer.                                                                                   |
| `relayout(): void` | No arguments or return value                                                     | No-op when disconnected or before initialization. Otherwise queues an update. With virtual metrics it also rereads the viewport and restarts mounted-item measurement.                                                                                                      |

The grid creates an always-present empty sentinel and moves declarative light-DOM children into its grid. Use one direct HTML element per declarative card. Style the host via its inherited `class` attribute. The layout attributes are read from the host and have no corresponding custom-property accessors on the element. In data mode those children are stored in a fragment and restored when returning to child rendering. Properties set before upgrade are replayed on first connection. Attribute changes and property assignments generally batch layout in a microtask. Sentinel changes can recreate observation immediately. An observer can fire when it is recreated while already intersecting.

| Event              | Payload                                                                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `masonry-layout`   | `CustomEvent<MasonryLayoutMetrics>` with the metrics as `detail` after an engine or virtual pass.                                                          |
| `masonry-reachend` | `CustomEvent` with `detail === null`. Requires `has-more`, no `loading`, and `IntersectionObserver`. Observation can start before a listener is installed. |

Both events bubble, are composed, and are noncancelable.

### `<bh-masonry-image>`

#### Image attributes

Attribute values are strings, with `null` indicating absence. Source attributes are applied when eager, previously activated, or intersecting. The element has the lifecycle hooks above and uses attributes to configure its internal image. Standard inherited attributes such as `class` style the host.

| Attribute                | Syntax                                                                   | Effective default and behavior                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`, `srcset`, `sizes` | Image URL, responsive candidates, and responsive size list, respectively | Absent. Any of these changing replaces the inner image. `sizes` is forwarded even before activation. If both source attributes are absent, lazy observation does not start.                           |
| `alt`                    | Alternative text                                                         | `""` when absent.                                                                                                                                                                                     |
| `width`, `height`        | HTML image dimensions in CSS pixels                                      | Absent. Forwarded verbatim. The ratio is derived only when both values converted with `Number` are > 0. Use positive integer dimensions.                                                              |
| `aspect-ratio`           | CSS ratio string                                                         | Uses the derived ratio or leaves the inline ratio unset when absent. An explicit invalid value does not request derivation.                                                                           |
| `eager`                  | Boolean flag                                                             | `false`. A present value other than `"false"` sets `loading="eager"` and activates sources. Otherwise uses `loading="lazy"`. A previously intersecting wrapper stays activated across source changes. |
| `fetchpriority`          | `"high" \| "low" \| "auto"`                                              | Absent. Forwarded as a browser hint.                                                                                                                                                                  |
| `root-margin`            | Intersection root margin string                                          | `"200px 0px"`. If `IntersectionObserver` is unavailable, activation is immediate once requested.                                                                                                      |

#### Events

`image-load` and `image-error` are bubbling, composed, noncancelable `CustomEvent`s with `detail === null`. Success includes a cached complete image with `naturalWidth > 0`, which is reported in a microtask by the cached-image path. Either result ends the pending state. Repeated identical results, stale image events, and results delivered while disconnected are ignored. A failed source is not retried automatically.

## Shared stylesheet and DOM hooks

### CSS custom properties

These are unregistered CSS custom properties. Values passed from JavaScript are `string` or unset. Set them on the grid or inherit them from an ancestor. The adapters set inline values for supplied styling props/attributes (and set an intrinsic-size default when containment is enabled). Values must satisfy the consuming CSS declaration. An invalid token stream can invalidate that declaration at computed-value time. Virtual geometry uses the measured/options path documented below, so CSS track overrides do not set virtual column geometry.

| Property                   | CSS value type                                       | CSS fallback and effect                                                                                              |
| -------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `--masonry-columns`        | `grid-template-columns` value                        | `repeat(auto-fill, minmax(min(100%, var(--masonry-min-col-width, 16rem)), 1fr))`. Controls nonvirtual column tracks. |
| `--masonry-min-col-width`  | CSS length-percentage for the default track template | `16rem`. Used by the default fluid template only.                                                                    |
| `--masonry-gap`            | Nonnegative CSS length-percentage or `normal`        | `1rem` on either axis unless an axis override exists.                                                                |
| `--masonry-row-gap`        | Nonnegative CSS length-percentage or `normal`        | `var(--masonry-gap, 1rem)`. Sets the CSS block-axis gap.                                                             |
| `--masonry-col-gap`        | Nonnegative CSS length-percentage or `normal`        | `var(--masonry-gap, 1rem)`. Sets the CSS inline-axis gap.                                                            |
| `--masonry-intrinsic-size` | `contain-intrinsic-size` value                       | `auto none auto 280px` at the stylesheet level. Used on direct children under the containment marker.                |

### Selectors, attributes, and animation

| Hook                              | Meaning                                                                                                                                                                                                                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.bh-masonry-wrapper`             | Inline-size query container named `masonry` for `@container masonry`.                                                                                                                                                                                                                |
| `.bh-masonry`                     | CSS Grid by default. Direct children get `align-self: start`, `min-inline-size: 0`, and `overflow-anchor: auto`.                                                                                                                                                                     |
| `.bh-masonry-item`                | Generated data item wrapper. In virtual mode, absolute positioning at `top: 0; left: 0` with `will-change: transform`. Adapters write pixel width and `translate3d(left, top, 0)` and set grid `block-size` to the total height.                                                     |
| `.bh-masonry-sentinel`            | Grid sibling with `min-block-size: 1px` and `overflow-anchor: none`. `aria-busy="true"` during loading, absent otherwise.                                                                                                                                                            |
| `data-masonry-mode`               | Grid mode `"native"`, `"js"`, or `"virtual"`. Virtual sets `display: block` and `position: relative`.                                                                                                                                                                                |
| `data-masonry-native`             | `"true"` opts into native CSS feature queries. Frameworks can emit the marker before hydration for eligible nonvirtual grids. An attached engine sets it only in native mode. CSS uses `display: grid-lanes` when supported, otherwise `grid-template-rows: masonry` when supported. |
| `data-masonry-content-visibility` | `"auto"` enables `content-visibility: auto` and the intrinsic-size fallback on direct children. Adapters omit it in virtual mode.                                                                                                                                                    |
| `data-masonry-index`              | Zero-based source index serialized as a string on virtual item wrappers.                                                                                                                                                                                                             |
| `.bh-masonry-image`               | Clips overflow. The image wrapper receives an inline aspect ratio when supplied or derived.                                                                                                                                                                                          |
| `.bh-masonry-image.pending`       | While the request is unsettled, shows a gradient with the `bh-masonry-shimmer` keyframes (`1.5s linear infinite`).                                                                                                                                                                   |
| `.bh-masonry-image img`           | Block image covering both logical axes with `object-fit: cover` and initial opacity 0. Adapters set `decoding="async"`.                                                                                                                                                              |
| `.bh-masonry-image img.loaded`    | Successful image becomes opaque with a `200ms ease` transition. `prefers-reduced-motion: reduce` disables the transition and shimmer.                                                                                                                                                |

## Core API

### Layout engine and native detection

```ts
new MasonryEngine(container: HTMLElement, options?: MasonryOptions)
createMasonry(container: HTMLElement, options?: MasonryOptions): MasonryEngine
computeMasonryOffsets(heights: number[], colCount: number, rowGap: number): number[]
detectNativeMasonry(): NativeMasonrySupport
shouldUseNativeMasonry(mode?: NativeMasonryMode): boolean
```

The constructor and factory attach to an existing HTML grid. Options default to `{}`. Use one engine per grid and apply `.bh-masonry` when using the bundled CSS. The constructor chooses mode once, initializes metrics, sets dataset markers, attaches available observers, and calls `refresh()`. Item selection covers direct HTML elements in DOM order. The JS path reads computed columns, computed row gap, and item border boxes, batches inline `margin-block-start` writes, and restores scroll when applicable. JS parses the numeric prefix of the computed row gap, falling back to zero (including for `normal`). Column counting uses the computed track list, skips line names and `none`, expands numeric `repeat()`, and clamps the count to at least one. Reserve that inline property for the engine. Native layout clears existing inline block-start margins on selected items. Cleanup removes managed margins without restoring earlier values.

`computeMasonryOffsets` is pure. Pass finite nonnegative border-box heights and row gap in CSS pixels and an integer column count. It follows grid row order and returns zero or negative block-start offsets. Empty input returns `[]`. A `colCount <= 1` returns all zeros for a nonempty input. Other invalid inputs are not normalized and can produce invalid results. See [layout behavior](./behavior.md).

`detectNativeMasonry()` checks global `CSS.supports("display", "grid-lanes")` first, then `CSS.supports("grid-template-rows", "masonry")`. It returns `"none"` if neither succeeds or the API is missing. `shouldUseNativeMasonry()` defaults to `"auto"`. `"off"` returns false without detection. `"force"` follows the same support check as `"auto"`.

#### Engine methods

All methods take no arguments. Without an owner window there is no layout pass.

| Method                               | Behavior                                                                                                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout(): void`                     | Cancels a queued frame, synchronizes items, and runs a pass immediately. Updates metrics and calls `onLayout` even if the layout values match the last pass. No-op after destruction. |
| `scheduleLayout(): void`             | Coalesces work into one pending animation frame. Runs synchronously if the owner window lacks `requestAnimationFrame`. No-op after destruction.                                       |
| `refresh(): void`                    | Synchronizes direct children and their resize observation, then schedules layout. No-op after destruction.                                                                            |
| `getMetrics(): MasonryLayoutMetrics` | Returns a shallow copy. Before the first pass both counts are zero. The last snapshot remains readable after destruction.                                                             |
| `destroy(): void`                    | Idempotently cancels work, disconnects both observers, clears managed margins and item state, and removes `data-masonry-mode` and `data-masonry-native`.                              |

#### `MasonryOptions`

| Field                | Type                                      | Default and behavior                                                                                                                                                                     |
| -------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `native?`            | `NativeMasonryMode`                       | `"auto"`. See native detection above.                                                                                                                                                    |
| `preserveScroll?`    | `ScrollPreserveStrategy`                  | `"anchor"`. Restores a visible anchor after managed JS margin changes when eligible.                                                                                                     |
| `scrollContainer?`   | `HTMLElement \| Window \| null`           | Omission and `null` use the grid's owner window, with the `ScrollPreserver` global-window fallback if the owner has no view.                                                             |
| `itemSelector?`      | `string`                                  | `undefined` or `""` selects all direct HTML elements. A nonempty selector uses `querySelectorAll` then intersects with direct HTML children. Invalid syntax throws a DOM selector error. |
| `observeMutations?`  | `boolean`                                 | Enabled by default. Requires `MutationObserver` and a value other than `false`. Observes direct child-list changes. Use `refresh()` for manual synchronization.                          |
| `observeItemResize?` | `boolean`                                 | Enabled by default. Requires `ResizeObserver` and a value other than `false`. Observes direct selected item border boxes. The container remains observed when the observer API exists.   |
| `onLayout?`          | `(metrics: MasonryLayoutMetrics) => void` | `undefined`. Receives a copy after each completed pass. An exception from the callback propagates from that invocation.                                                                  |

#### Layout types

| Export                   | Definition and interpretation                                                                                                                                                                                                                                                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NativeMasonryMode`      | `"auto" \| "force" \| "off"`.                                                                                                                                                                                                                                                                                                                       |
| `NativeMasonrySupport`   | `"grid-lanes" \| "masonry" \| "none"`.                                                                                                                                                                                                                                                                                                              |
| `ScrollPreserveStrategy` | `"anchor" \| "none"`.                                                                                                                                                                                                                                                                                                                               |
| `MasonryLayoutMetrics`   | `columnCount: number`, `itemCount: number`, `mode: "native" \| "js" \| "virtual"`, `renderedCount?: number`, `totalHeight?: number`. Counts are unitless. The adapters populate `renderedCount` (mounted item count) and `totalHeight` (CSS pixels) in virtual mode. The engine reports direct selected HTML children and omits the virtual fields. |

### Scroll preservation

```ts
new ScrollPreserver(container?: HTMLElement | Window | null)
readonly scrollContainer: HTMLElement | Window | null
capture(items: readonly HTMLElement[], rects?: readonly Pick<DOMRectReadOnly, "top" | "bottom">[]): Snapshot
restore(snapshot: Snapshot): number
```

The constructor defaults to the global window when omitted or passed `null`, or to `null` without a global window. `capture` uses supplied rectangles by item index and reads missing entries from the DOM. It chooses the first intersecting item crossing the viewport top or, failing that, the nearest intersecting item below it. The element viewport starts at its border-box top plus `clientTop`. The window viewport starts at zero.

`Snapshot` has `anchor: HTMLElement | null`, `beforeTop: number`, and `scrollTop: number`. Both numbers are CSS pixels. They record the anchor top relative to the viewport and the captured scroll offset. With no eligible anchor, `anchor` is `null` and `beforeTop` is zero.

`restore` skips adjustment if there is no scroller, the captured offset is ≤ `1px`, the anchor is missing or disconnected, or the absolute requested correction is ≤ `0.5px`. Otherwise it calls window `scrollBy(0, delta)` or adds to element `scrollTop`. Returns the requested signed delta in CSS pixels, or zero when skipped. Browser clamping can reduce the actual movement.

### Virtual layout and measurements

#### Pure calculations

```ts
resolveColumnGeometry(containerWidth: number, columns: number | undefined, minColumnWidth: number, columnGap: number): VirtualColumnGeometry
computeVirtualLayout(heights: readonly number[], options: VirtualMasonryOptions): {
  items: VirtualItemLayout[];
  columns: VirtualItemLayout[][];
  totalHeight: number;
}
sliceVirtualWindow(columns: readonly (readonly VirtualItemLayout[])[], totalHeight: number, viewportTop: number, viewportHeight: number, overscan?: number): VirtualWindow
```

- `resolveColumnGeometry` takes widths and gap in CSS pixels. Nonpositive or nonfinite container width returns one zero-width column. A finite explicit count ≥ 1 is floored. Otherwise the fluid count is at least one and uses `floor((containerWidth + gap) / (minWidth + gap))`. An invalid minimum uses `256px`. Nonpositive or nonfinite gap is zero. Width is the available space after intercolumn gaps divided by count, clamped to zero.
- `computeVirtualLayout` assigns items to the shortest logical column, breaking ties by the lowest column index. Missing, nonpositive, or nonfinite indexed heights use the effective estimate. Items are returned in source order, and per-column lists in placement order. Total height excludes the trailing row gap. A nonpositive item count returns two empty arrays and height zero. Supply an integer item count and finite geometry. Invalid array lengths can throw `RangeError` and nonfinite dimensions can propagate invalid positions.
- `sliceVirtualWindow` expects columns in layout order with monotone positions and bottoms, as produced by the layout function with valid geometry. It binary-searches each column and includes items touching either viewport-plus-overscan boundary. Lengths and offsets are CSS pixels relative to the grid. Negative viewport height is clamped to zero. Overscan defaults to `300` and becomes zero if nonpositive or nonfinite. It returns source-index-sorted items and echoes `totalHeight`.

#### `VirtualMasonryController`

`new VirtualMasonryController()` takes no arguments and starts with an empty per-key height cache. It requires no DOM and owns no observers.

| Method                                                                                                                                                        | Behavior                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `measure(key: string \| number, height: number): boolean`                                                                                                     | Records a positive finite height in CSS pixels and returns true if written. Ignores invalid heights and changes under `0.5px` from the stored value.                                                                                      |
| `getHeight(key: string \| number): number \| undefined`                                                                                                       | Returns the cached CSS-pixel height or `undefined` for an unknown key.                                                                                                                                                                    |
| `prune(activeKeys: ReadonlySet<string \| number>): void`                                                                                                      | Deletes cached heights for keys outside the supplied set.                                                                                                                                                                                 |
| `clear(): void`                                                                                                                                               | Clears the cache. Takes no arguments.                                                                                                                                                                                                     |
| `compute(keys: readonly (string \| number)[], options: Omit<VirtualMasonryOptions, "itemCount">, viewportTop: number, viewportHeight: number): VirtualWindow` | Uses `keys.length` as item count and looks up heights in key order. Unknown keys use estimates. Delegates viewport filtering to `sliceVirtualWindow` with `options.overscan`. Leaves the cache intact. Duplicate keys share measurements. |

#### Virtual layout types

| Export                  | Fields and units                                                                                                                                                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VirtualColumnGeometry` | `columnCount: number` (count), `columnWidth: number` (CSS pixels).                                                                                                                                                                           |
| `VirtualItemLayout`     | `index: number` and `column: number` (zero-based source and logical column indexes), `top: number`, `left: number`, `width: number`, `height: number` (CSS pixels). `left` is physical even under RTL.                                       |
| `VirtualWindow`         | `items: VirtualItemLayout[]` (in source order), `totalHeight: number` (CSS pixels), `startIndex: number` and `endIndex: number` (inclusive minimum and maximum source indexes, `0` and `-1` if empty). The indexes can span unmounted items. |

`VirtualMasonryOptions` fields for `computeVirtualLayout` and the controller are listed below.

| Field                                | Type          | Default and behavior                                                                                               |
| ------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `itemCount`                          | `number`      | Required finite integer for `computeVirtualLayout`. The controller derives it from `keys.length`.                  |
| `columnCount`                        | `number`      | Required finite count, floored then clamped to at least 1.                                                         |
| `columnWidth`, `rowGap`, `columnGap` | `number` each | Required finite CSS pixels. Negative values clamp to zero.                                                         |
| `estimatedItemHeight`                | `number`      | Required CSS-pixel estimate. Invalid or nonpositive values fall back to `280`.                                     |
| `overscan?`                          | `number`      | Effective `300px` in controller windowing. Ignored by full-layout calculation.                                     |
| `rtl?`                               | `boolean`     | Effective `false`. True mirrors physical column positions while retaining logical column indexes and source order. |

### DOM helpers

#### CSS value resolution

| Signature                                                                                                                                   | Behavior                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parseCssLength(value: string \| undefined, rootFontSize: number, fallback: number): number`                                                | All arguments required. Trims and parses the numeric prefix. A finite prefix ending with case-sensitive `rem` is multiplied by the supplied root font size (CSS pixels). Otherwise returns the prefix as CSS pixels. Missing, empty, or nonnumeric input returns the supplied fallback. Negative values are preserved. |
| `resolveColumnTracks(columns: number \| undefined): string \| undefined`                                                                    | Required argument. Returns `repeat(n, minmax(0, 1fr))` for a finite count ≥ 1 after flooring, otherwise `undefined`.                                                                                                                                                                                                   |
| `resolveIntrinsicSize(useContentVisibility: boolean, intrinsicSize: string \| undefined, estimatedItemHeight: number): string \| undefined` | All arguments required. When enabled, returns the explicit string if present or interpolates the height in `auto none auto <height>px`. Returns `undefined` when disabled. Performs no CSS or height validation.                                                                                                       |

#### Virtual viewport and item observation

```ts
readVirtualViewportMetrics(element: HTMLElement, options: VirtualViewportOptions, fallbackWidth?: number): VirtualViewportMetrics | null
observeVirtualViewport(element: HTMLElement, options: VirtualViewportOptions, onUpdate: (metrics: VirtualViewportMetrics) => void): () => void
observeVirtualItemHeight(node: HTMLElement, itemKey: string | number, controller: VirtualMasonryController, onChange: () => void): () => void
```

- `readVirtualViewportMetrics` defaults `fallbackWidth` to `960px`. Returns `null` without an owner window. Uses nonzero `clientWidth` or the bounding rectangle width, and if that result is nonpositive uses the fallback. Uses the computed root font size or `16px`. For an element scroller, viewport top is the scroller rect top minus the grid rect top clamped to zero. Height uses `clientHeight`, then rect height, then `600px`. For a window or no explicit target, top is the negated grid rect top clamped to zero and height is the owner window's `innerHeight` or `900px`.
- `observeVirtualViewport` sets `data-masonry-mode="virtual"` and immediately reads metrics with an initial `960px` width fallback. Subsequent reads reuse the last width as fallback. Listens to the target's scroll, owner-window resize, and grid resize when available. Batches updates into animation frames when supported, otherwise reads synchronously in the event callback. Without an owner window, reads do not call `onUpdate`. Cleanup cancels pending work, disconnects observation, removes listeners, and deletes the marker if still `"virtual"`.
- `observeVirtualItemHeight` immediately measures the node's rect height, then observes its border box if possible. On resize it uses the first border-box block size or a fresh rect height. Calls `onChange` only when the controller accepts the measurement. Cleanup disconnects the observer and leaves the cached measurement available.

`VirtualViewportMetrics` has `containerWidth: number`, `rowGap: number`, `columnGap: number`, `minColWidth: number`, `viewportTop: number`, and `viewportHeight: number` in CSS pixels, and `isRtl: boolean`.

| `VirtualViewportOptions` field | Type                            | Default and behavior                                                                                                                                     |
| ------------------------------ | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minColumnWidth?`              | `string`                        | `undefined` means 16 times the computed root font size. Reads the option directly rather than measuring the CSS track minimum.                           |
| `gap?`                         | `string`                        | `undefined`. Shared override for both axis gaps.                                                                                                         |
| `rowGap?`, `columnGap?`        | `string` each                   | `undefined`. Resolve from axis override, shared option, then computed axis gap. `parseCssLength` falls back to `16px` for missing or unparseable values. |
| `dir?`                         | `"ltr" \| "rtl" \| "auto"`      | `undefined`. Explicit LTR/RTL wins. Auto or omission reads computed direction.                                                                           |
| `scrollContainer?`             | `HTMLElement \| Window \| null` | `undefined`. Nullish uses the owner window. An explicit window changes the listener target while geometry still uses the owner window.                   |

#### Sentinel observation

`observeSentinel(element: HTMLElement, options: SentinelOptions, onReachEnd: () => void): () => void` requires all three arguments. It uses one intersection observer and fires when a batch first contains an intersecting entry. A batch without intersecting entries rearms it. When disabled or unsupported, returns a no-op without invoking the callback. Otherwise the returned function disconnects observation.

| `SentinelOptions` field | Type                            | Default and behavior                                                                                                     |
| ----------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `scrollContainer?`      | `HTMLElement \| Window \| null` | `undefined`. An element is the observer root. Any window, `null`, or omission uses the viewport.                         |
| `rootMargin?`           | `string`                        | `"200px 0px"`. Pass one to four CSS pixel or percentage offsets. Invalid syntax can throw from the observer constructor. |
| `hasMore?`              | `boolean`                       | `true`. False skips observation.                                                                                         |
| `loading?`              | `boolean`                       | `false`. True skips observation.                                                                                         |

### Lazy image observation

`observeLazyImage(el: Element, onEnter: () => void, options?: LazyImageOptions): () => void` defaults options to `{}`. It shares observers by root, whitespace-normalized margin, and sorted unique thresholds. The callback runs once on an intersecting entry, after unregistering itself. Cleanup is safe to repeat, unregisters that callback, and releases an empty pool. If `IntersectionObserver` is unavailable, calls `onEnter` synchronously and returns a no-op.

#### `LazyImageOptions`

| Field         | Type                          | Default and behavior                                                                                                                                                                                   |
| ------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `root?`       | `Element \| Document \| null` | `null`, the viewport. Otherwise uses the supplied intersection root.                                                                                                                                   |
| `rootMargin?` | `string`                      | `"0px"`. Pass one to four CSS pixel or percentage offsets. Invalid syntax can throw from the observer constructor. Image components supply their own `"200px 0px"` default.                            |
| `threshold?`  | `number \| number[]`          | `0`. Ratios from 0 to 1 inclusive. Arrays are deduplicated and sorted without mutating the input. Out-of-range values can throw. Delivery checks `isIntersecting` on entries provided by the observer. |
