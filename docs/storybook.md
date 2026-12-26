# Storybook

[한국어](./storybook.ko.md) · [← README](../README.md)

Storybook 11 shows the `@blueheartsworkshop/svelte-masonry` components in isolation. A published copy is available at [blueheartsworkshop.github.io/svelte-masonry/storybook](https://blueheartsworkshop.github.io/svelte-masonry/storybook/).

![Storybook 11 Masonry component showcase with live controls](./images/storybook-showcases.png)

## Story catalog

The `Introduction` page links to the component stories.

| Masonry story                  | Shows                                                      |
| ------------------------------ | ---------------------------------------------------------- |
| Default                        | Mixed-height cards with live controls                      |
| Fluid Container Queries        | Fluid tracks and card styles that use `@container masonry` |
| Scroll Preservation            | Anchoring while a card expands in a nested scroll area     |
| Infinite Scroll                | `onreachend` and a sentinel snippet appending batches      |
| RTL Layout                     | Right-to-left placement                                    |
| Native Progressive Enhancement | `native="auto"` next to `native="off"`                     |
| Children Slot Mode             | Cards supplied through the `children` snippet              |

| MasonryImage story    | Shows                                       |
| --------------------- | ------------------------------------------- |
| Default               | Reserved space, shimmer, and fade-in        |
| Eager LCP             | Eager loading with `fetchpriority="high"`   |
| Lazy Gallery          | Images loading as they enter view           |
| Aspect Ratio Variants | Square, landscape, widescreen, and portrait |

## Controls

- **Masonry** — `columns` (`0` means fluid), `minColumnWidth`, `gap`, `native`, `preserveScroll`, `dir`, `itemCount`, `showImages`, `showScrollControls`, `enableInfiniteScroll`, `narrowContainer`.
- **MasonryImage** — `aspectRatio`, `eager`, `fetchpriority`, `rootMargin`. The gallery and ratio stories hide `aspectRatio`.

## Themes

Use the **Theme** toolbar item to switch between light and dark. Add `?globals=theme:dark` to a URL to open it in dark mode.

## Run and build

```bash
pnpm storybook        # development server on port 6006
pnpm build-storybook  # static build in storybook-static/
```

The Pages workflow builds the published copy into `site-dist/storybook`. See [releasing](./releasing.md) for the release process.
