# svelte-masonry

[![CI](https://github.com/BlueHeartsWorkShop/svelte-masonry/actions/workflows/ci.yml/badge.svg)](https://github.com/BlueHeartsWorkShop/svelte-masonry/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
![Svelte 5](https://img.shields.io/badge/Svelte-5-FF3E00)
![Zero Runtime Deps](https://img.shields.io/badge/runtime%20dependencies-0-0d9488)

[한국어](./README.ko.md)

Responsive masonry for Svelte 5, with scroll preservation and a framework-agnostic JavaScript engine. Use it for galleries and card feeds with mixed item heights.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/images/playground-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="./docs/images/playground-light.png">
  <img src="./docs/images/playground-light.png" alt="Interactive masonry playground with layout controls and a card grid">
</picture>

[Interactive Playground](https://blueheartsworkshop.github.io/svelte-masonry/) · [Storybook 11](https://blueheartsworkshop.github.io/svelte-masonry/storybook/)

- **One-pass packing.** CSS Grid places cards in DOM order. The JavaScript fallback closes vertical gaps with `margin-block-start` and supports RTL through logical CSS properties.
- **Scroll preservation.** During JavaScript packing, the engine compensates for a visible anchor card's movement in the window or an element scroll container.
- **Progressive enhancement.** `native="auto"` prefers CSS Grid Lanes, then CSS Masonry, then JavaScript packing.
- **Svelte 5 and SSR.** Runes and snippets support data-driven rendering and direct children. Browser observers and the engine start after mount.
- **Container queries.** Use `@container masonry` to style cards based on the gallery's inline size.
- **Images with reserved space.** `MasonryImage` uses `aspect-ratio`, a shared `IntersectionObserver` for lazy loading, and a skeleton followed by an image fade-in.
- **DOM virtualization & `content-visibility`.** Pass `virtual` (`overscan`, `estimatedItemHeight`) for absolute `translate3d` windowing on large feeds, or `contentVisibility` (`contain-intrinsic-size`) for lightweight off-screen deferral.
- **Pagination guard.** Pair `onreachend` with `loading` and `hasMore` to prevent duplicate fetches and expose `aria-busy` on the sentinel.
- **Zero runtime dependencies.** Svelte 5 is a peer dependency for the components. The core works without a framework.

![Standard CSS Grid leaves space under shorter cards. The JavaScript fallback calculates non-positive offsets to pack each column.](./docs/images/packing-flow-en.svg)

## Entry points

| Import path                                     | Exports                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `@blueheartsworkshop/svelte-masonry`            | `Masonry`, `MasonryImage`, and all core exports. `Masonry` imports the layout CSS.                           |
| `@blueheartsworkshop/svelte-masonry/core`       | Framework-agnostic engine, native detection, scroll preservation, lazy image observer, and TypeScript types. |
| `@blueheartsworkshop/svelte-masonry/styles.css` | Standalone layout stylesheet for the core or explicit CSS imports.                                           |

## Quick start

```sh
pnpm add @blueheartsworkshop/svelte-masonry
```

### Data-driven rendering

Pass `items` and an `item` snippet. Each item gets a grid cell wrapper. Use a stable `key` for lists that can change order.

```svelte
<script lang="ts">
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  const cards = [
    { id: 'ridge', title: 'Ridge trail', description: 'An exposed route along the ridge.' },
    { id: 'forest', title: 'Forest loop', description: 'A shaded route.' }
  ];
</script>

<Masonry items={cards} key={(card) => card.id} minColumnWidth="14rem" gap="1rem">
  {#snippet item(card)}
    <article>
      <h2>{card.title}</h2>
      <p>{card.description}</p>
    </article>
  {/snippet}
</Masonry>
```

### Children snippet

Markup inside `Masonry` becomes its implicit `children` snippet. Each direct HTML child becomes a grid item.

```svelte
<script>
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';
</script>

<Masonry columns={2} gap="0.75rem">
  <article>Ridge trail</article>
  <article>Forest loop</article>
</Masonry>
```

### Eager and lazy images

For an image expected to be the Largest Contentful Paint (LCP) element, set `eager` and `fetchpriority="high"`. For other images, omit `eager` to load them near the viewport. Supply `width` and `height`, or `aspectRatio`, to reserve space before loading.

```svelte
<script>
  import { Masonry, MasonryImage } from '@blueheartsworkshop/svelte-masonry';
</script>

<Masonry minColumnWidth="14rem">
  <MasonryImage
    src="/ridge.jpg"
    alt="Trail along a rocky ridge"
    width={800}
    height={600}
    eager
    fetchpriority="high"
  />
  <MasonryImage
    src="/forest.jpg"
    alt="Path through a forest"
    width={600}
    height={800}
  />
</Masonry>
```

### Vanilla JavaScript

With a bundler that supports CSS imports, load the stylesheet and attach the engine to an existing grid. Call `destroy()` when unmounting it.

```html
<div class="sm-masonry-wrapper">
  <div id="gallery" class="sm-masonry">
    <article>Ridge trail</article>
    <article>Forest loop</article>
  </div>
</div>
```

```js
import { createMasonry } from "@blueheartsworkshop/svelte-masonry/core";
import "@blueheartsworkshop/svelte-masonry/styles.css";

const engine = createMasonry(document.getElementById("gallery"), {
  onLayout: ({ columnCount, mode }) => console.log(columnCount, mode),
});

function unmountGallery() {
  engine.destroy();
}
```

Set `--masonry-columns` or `--masonry-min-col-width` on the grid to control its tracks. Use `--masonry-gap` for both axes, with `--masonry-row-gap` and `--masonry-col-gap` as per-axis overrides.

## Documentation

The Playground also supports right-to-left (RTL) layout. [RTL screenshot](./docs/images/playground-rtl.png)

- [API reference](./docs/api.md) ([한국어](./docs/api.ko.md))
- [Layout and scroll behavior](./docs/behavior.md) ([한국어](./docs/behavior.ko.md))
- [Comparison](./docs/comparison.md) ([한국어](./docs/comparison.ko.md))
- [Customization](./docs/customizing.md) ([한국어](./docs/customizing.ko.md))
- [Theming](./docs/theming.md) ([한국어](./docs/theming.ko.md))
- [Performance](./docs/performance.md) ([한국어](./docs/performance.ko.md))
- [Storybook](./docs/storybook.md) ([한국어](./docs/storybook.ko.md))
- [Releasing](./docs/releasing.md) ([한국어](./docs/releasing.ko.md))
- [Changelog](./CHANGELOG.md) ([한국어](./CHANGELOG.ko.md))

## Development

Use Node 22 or later and `pnpm@12.29.0`. CI runs the following checks on Node 22 and 24. If Chromium's system dependencies are already available locally, use `pnpm exec playwright install chromium` to install the browser. [CI workflow](./.github/workflows/ci.yml)

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm check:release
pnpm build
pnpm typecheck
pnpm test:coverage
pnpm check:packages
pnpm build:site
pnpm build-storybook
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
```

| Command                | Purpose                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`             | Start the local Vite demo used by Playwright.                                                                            |
| `pnpm lint`            | Check lint rules, formatting, and import order with Biome.                                                               |
| `pnpm format`          | Apply Biome formatting.                                                                                                  |
| `pnpm typecheck`       | Run `svelte-check` and `tsc --noEmit`.                                                                                   |
| `pnpm test:coverage`   | Run Vitest with the v8 coverage provider.                                                                                |
| `pnpm test:e2e`        | Run Chromium tests, including automated WCAG 2.1 A and AA checks with `@axe-core/playwright` on the demo in LTR and RTL. |
| `pnpm check:packages`  | Pack the built library and validate the tarball with strict `publint`, `attw`, and file checks.                          |
| `pnpm check:release`   | Check the SemVer version, Playground badge, and matching headings in both changelogs.                                    |
| `pnpm storybook`       | Start Storybook 11 on port `6006`.                                                                                       |
| `pnpm build-storybook` | Build static Storybook output in `storybook-static/`.                                                                    |
| `pnpm build:site`      | Build the GitHub Pages Playground in `site-dist/`.                                                                       |

## License

[MIT](./LICENSE)
