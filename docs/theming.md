# Theming

[한국어](./theming.ko.md) · [← README](../README.md)

`@blueheartsworkshop/svelte-masonry` styles layout and image loading only. Card colors, typography, and themes belong to your app.

## Custom properties

| Property                  | Controls             | Fallback                   |
| ------------------------- | -------------------- | -------------------------- |
| `--masonry-columns`       | Grid track list      | `auto-fill` tracks         |
| `--masonry-min-col-width` | Minimum fluid column | `16rem`                    |
| `--masonry-gap`           | Both gaps            | `1rem`                     |
| `--masonry-row-gap`       | Block-axis gap       | `var(--masonry-gap, 1rem)` |
| `--masonry-col-gap`       | Inline-axis gap      | `var(--masonry-gap, 1rem)` |

The `columns`, `minColumnWidth`, `gap`, `rowGap`, and `columnGap` props set these properties inline and therefore override your stylesheet. Omit a prop to control its value from CSS.

## Container queries

The wrapper is an inline-size query container named `masonry`, so styles can respond to the available width instead of the viewport.

```svelte
<style>
  :global(.gallery > .sm-masonry) {
    --masonry-gap: 0.75rem;
  }

  @container masonry (inline-size >= 48rem) {
    :global(.gallery > .sm-masonry) {
      --masonry-gap: 1.25rem;
    }
  }
</style>
```

## Light and dark mode

The library ships no dark theme. The `MasonryImage` skeleton uses fixed light colors, so override it in dark mode. This example follows a `dark` class on the root element.

```svelte
<MasonryImage class="photo" src="/photos/coast.jpg" alt="A rocky coastline" width={1200} height={800} />

<style>
  :global(:root.dark .photo.sm-masonry-image.pending) {
    background: linear-gradient(100deg, #2b2d27 20%, #3a3c34 45%, #2b2d27 70%) 100% / 220% 100%;
  }
</style>
```

To follow the system setting instead, put the rule inside `@media (prefers-color-scheme: dark)`.

## Right-to-left

Pass `dir="rtl"` to `Masonry`, or let it inherit from an ancestor. The first card then starts on the right. The engine uses logical properties, so prefer `margin-inline`, `padding-inline`, and `text-align: start` in card styles.

## Image placeholders

A wrapper has the `pending` class until the current source loads or fails. Change the background to restyle the skeleton, and use `animation` to change or remove the shimmer. Keep reduced-motion preferences when you replace the animation.

```svelte
<style>
  :global(.photo.sm-masonry-image.pending) {
    background: #e8e2d8;
    animation: none;
  }

  :global(.photo.sm-masonry-image img) {
    transition-duration: 320ms;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.photo.sm-masonry-image img) {
      transition: none;
    }
  }
</style>
```

See [customization](./customizing.md) for column recipes and the [API reference](./api.md) for selectors.
