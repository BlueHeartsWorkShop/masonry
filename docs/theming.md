# Theming

[한국어](./theming.ko.md) · [← README](../README.md)

The bundled stylesheet covers layout and image loading only. Card colors, typography, and themes belong to your app. This page lists every styling hook in the stylesheet and the DOM helpers, with exact defaults. It applies to the Core, React, Vue, Svelte, and Web Component packages.

## Loading the stylesheet

The framework and Web Component packages import the stylesheet themselves. With the core package, import it and provide both elements.

```js
import "@blueheartsworkshop/masonry/styles.css";
```

```html
<div class="bh-masonry-wrapper">
  <div class="bh-masonry">
    <article>A</article>
  </div>
</div>
```

The snippets below are plain CSS for a global stylesheet. In a Svelte `<style>` block wrap selectors in `:global(...)`; in Vue scoped styles use `:deep(...)`.

## Custom properties

| Property                   | Controls                   | Default                                                         |
| -------------------------- | -------------------------- | --------------------------------------------------------------- |
| `--masonry-columns`        | `grid-template-columns`    | `repeat(auto-fill, minmax(min(100%, <min column width>), 1fr))` |
| `--masonry-min-col-width`  | Minimum fluid column width | `16rem`                                                         |
| `--masonry-gap`            | Both gaps                  | `1rem`                                                          |
| `--masonry-row-gap`        | Block-axis gap             | `var(--masonry-gap, 1rem)`                                      |
| `--masonry-col-gap`        | Inline-axis gap            | `var(--masonry-gap, 1rem)`                                      |
| `--masonry-intrinsic-size` | `contain-intrinsic-size`   | `auto none auto 280px`                                          |

These six are the only custom properties. There are no color, shimmer, or timing tokens.

`--masonry-min-col-width` has no effect once `--masonry-columns` is set. All six inherit, so a value on `:root` or an ancestor reaches every gallery below it, including nested ones.

```css
.gallery > .bh-masonry-wrapper > .bh-masonry,
.gallery > .bh-masonry {
  --masonry-min-col-width: 14rem;
  --masonry-row-gap: 1.5rem;
  --masonry-col-gap: 1rem;
}
```

### Props that write inline values

| Prop (attribute)                      | Property written inline                            |
| ------------------------------------- | -------------------------------------------------- |
| `columns`                             | `--masonry-columns` as `repeat(n, minmax(0, 1fr))` |
| `minColumnWidth` (`min-column-width`) | `--masonry-min-col-width`                          |
| `gap`                                 | `--masonry-gap`                                    |
| `rowGap` (`row-gap`)                  | `--masonry-row-gap`                                |
| `columnGap` (`column-gap`)            | `--masonry-col-gap`                                |
| `intrinsicSize` (`intrinsic-size`)    | `--masonry-intrinsic-size`                         |

Inline values beat stylesheet rules. Omit a prop to control its value from CSS. `columns` is rounded down, and values below `1` are ignored.

When `contentVisibility` is enabled, the components always write `--masonry-intrinsic-size`, using `intrinsicSize` or `auto none auto <estimatedItemHeight>px`. Change it through those props, not through CSS.

### Virtual mode differences

Virtual mode positions cards in JavaScript, so parts of the CSS cascade do not apply.

| Setting                                                   | In virtual mode                                                                           |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `--masonry-row-gap`, `--masonry-col-gap`, `--masonry-gap` | Honored through the computed `row-gap` and `column-gap` when the matching prop is omitted |
| `--masonry-columns`, `--masonry-min-col-width`            | Ignored. Use the `columns` or `minColumnWidth` props                                      |
| Gap and width props                                       | Only `px` and `rem` are converted. Other units are read as pixels                         |

## Classes

| Selector                       | Element                                  | Bundled declarations                                                                                                           |
| ------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `.bh-masonry-wrapper`          | Outer element                            | `container: masonry / inline-size`                                                                                             |
| `.bh-masonry`                  | Grid                                     | `display: grid`, `grid-template-columns`, `row-gap`, `column-gap`                                                              |
| `.bh-masonry > *`              | Every direct child                       | `align-self: start`, `min-inline-size: 0`, `overflow-anchor: auto`                                                             |
| `.bh-masonry-item`             | Wrapper created for `items` rendering    | Styled only in virtual mode                                                                                                    |
| `.bh-masonry-sentinel`         | End marker for infinite loading          | `min-block-size: 1px`, `overflow-anchor: none`                                                                                 |
| `.bh-masonry-image`            | Image wrapper                            | `overflow: hidden`                                                                                                             |
| `.bh-masonry-image.pending`    | Wrapper before the source loads or fails | Skeleton gradient and shimmer                                                                                                  |
| `.bh-masonry-image img`        | Image                                    | `display: block`, `inline-size: 100%`, `block-size: 100%`, `object-fit: cover`, `opacity: 0`, `transition: opacity 200ms ease` |
| `.bh-masonry-image img.loaded` | Loaded image                             | `opacity: 1`                                                                                                                   |

Do not change `align-self`, set block margins, span columns, or use `grid-auto-flow: dense` on direct children. JavaScript packing depends on one card per cell. Style an inner element instead.

A failed image loses `pending` but never gains `loaded`, so it stays invisible. Handle the error event and render a fallback.

## Data attributes

| Attribute                         | Values                    | Set on       | Set by and effect                                                                                                                      |
| --------------------------------- | ------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `data-masonry-mode`               | `native`, `js`, `virtual` | Grid         | Engine or virtual observer. `virtual` switches the grid to `display: block; position: relative`                                        |
| `data-masonry-native`             | `true`                    | Grid         | Components before mount when `native` is not `off`; the engine keeps or removes it after detection. Gates the native `@supports` rules |
| `data-masonry-content-visibility` | `auto`                    | Grid         | `contentVisibility`. Adds `content-visibility: auto` to direct children                                                                |
| `data-masonry-index`              | Source index              | Virtual item | Virtual mode. Not used by the stylesheet                                                                                               |

```css
.bh-masonry[data-masonry-mode="js"] > * {
  outline: 1px dashed currentColor;
}
```

Treat these attributes as read-only.

## Container queries

The wrapper is an inline-size query container named `masonry`. The stylesheet declares the container but ships no `@container` rules, so breakpoints are yours.

```css
.bh-masonry {
  --masonry-gap: 0.75rem;
}

@container masonry (inline-size >= 48rem) {
  .bh-masonry {
    --masonry-gap: 1.25rem;
  }
}
```

- A query can style descendants of the wrapper, not the wrapper itself.
- With nested galleries, the nearest `masonry` ancestor answers the query.
- Inline-size containment means the wrapper cannot take its width from its content. In a shrink-to-fit parent (float, `inline-block`, or an unstretched flex item), give it a width.
- `<bh-masonry>` is an unstyled custom element. Add `bh-masonry, bh-masonry-image { display: block; }`.

## Light and dark mode

The library ships no dark theme and no `prefers-color-scheme` rule. The image skeleton uses fixed light colors.

### Skeleton and shimmer values

| Part              | Value                                                            |
| ----------------- | ---------------------------------------------------------------- |
| Gradient          | `linear-gradient(100deg, #e5e7eb 20%, #f3f4f6 45%, #e5e7eb 70%)` |
| Position and size | `100% / 220% 100%`                                               |
| Animation         | `bh-masonry-shimmer 1.5s linear infinite`                        |
| Keyframes         | `to { background-position: -100% 0; }`                           |
| Fade-in           | `opacity 200ms ease`                                             |

Override `background-image` to change only the colors and keep the shimmer. For a `dark` class on the root element:

```css
:root.dark .bh-masonry-image.pending {
  background-image: linear-gradient(100deg, #2b2d27 20%, #3a3c34 45%, #2b2d27 70%);
}
```

To follow the system setting:

```css
@media (prefers-color-scheme: dark) {
  :root .bh-masonry-image.pending {
    background-image: linear-gradient(100deg, #2b2d27 20%, #3a3c34 45%, #2b2d27 70%);
  }
}
```

For a static placeholder:

```css
:root .bh-masonry-image.pending {
  background: #e8e2d8;
  animation: none;
}
```

To style one gallery or image, scope by your class. Svelte and React put `class` / `className` and Vue puts `class` on `.bh-masonry-image` itself (`.photo.bh-masonry-image`). On a Web Component the class stays on the host (`.photo .bh-masonry-image`).

## Right-to-left

Pass `dir="rtl"` to the gallery or inherit it from an ancestor. The first card then starts on the right.

| Rule or write            | Property                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------- |
| Direct children          | `min-inline-size`                                                                  |
| Sentinel                 | `min-block-size`                                                                   |
| Image                    | `inline-size`, `block-size`                                                        |
| JavaScript packing       | `margin-block-start`                                                               |
| Virtual mode (exception) | Physical `top: 0; left: 0` plus `translate3d`, with columns mirrored in JavaScript |

Use `margin-inline`, `padding-inline`, and `text-align: start` in card styles. There are no `[dir="rtl"]` rules to override. In virtual mode, direction is read on attach, scroll, and resize; call `relayout()` after changing `dir` on an ancestor.

## Reduced motion

Under `prefers-reduced-motion: reduce` the stylesheet does two things:

- `.bh-masonry-image.pending { animation: none; }`
- `.bh-masonry-image img { transition: none; }`

The skeleton stays visible and loaded images appear without a fade. Layout is never animated by the library. A more specific rule of yours also beats these, so put custom motion behind `no-preference`.

```css
@media (prefers-reduced-motion: no-preference) {
  :root .bh-masonry-image img {
    transition: opacity 320ms ease;
  }
}
```

## Specificity and overrides

The stylesheet uses no `!important` and no cascade layers.

| Selector                                                      | Specificity |
| ------------------------------------------------------------- | ----------- |
| `.bh-masonry`, `.bh-masonry > *`                              | `0,1,0`     |
| `.bh-masonry-image img`                                       | `0,1,1`     |
| `.bh-masonry[data-masonry-native="true"]`                     | `0,2,0`     |
| `.bh-masonry[data-masonry-mode="virtual"]`                    | `0,2,0`     |
| `.bh-masonry[data-masonry-content-visibility="auto"] > *`     | `0,2,0`     |
| `.bh-masonry-image.pending`                                   | `0,2,0`     |
| `.bh-masonry-image img.loaded`                                | `0,2,1`     |
| `.bh-masonry[data-masonry-mode="virtual"] > .bh-masonry-item` | `0,3,0`     |

- The components import the stylesheet from JavaScript, so its order relative to your CSS depends on the bundler. Do not rely on equal specificity; exceed it.
- Unlayered library rules beat rules inside your `@layer`, whatever their specificity. To layer them, import the file yourself with `@import "@blueheartsworkshop/masonry/styles.css" layer(masonry);` in core projects. A component's own import stays unlayered.
- Inline styles from props, packing, and virtual mode beat every non-`!important` rule.

See [customization](./customizing.md) for column recipes, [layout behavior](./behavior.md) for how the engine uses these styles, [troubleshooting](./troubleshooting.md), and the [API reference](./api.md).
