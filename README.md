# @blueheartsworkshop/masonry

[![CI](https://github.com/BlueHeartsWorkShop/masonry/actions/workflows/ci.yml/badge.svg)](https://github.com/BlueHeartsWorkShop/masonry/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/masonry/blob/main/LICENSE)
![Frameworks](https://img.shields.io/badge/React%20%C2%B7%20Vue%203%20%C2%B7%20Svelte%205%20%C2%B7%20WC-18181b)
![Zero Runtime Deps](https://img.shields.io/badge/runtime%20dependencies-0-0d9488)

[한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/README.ko.md)

Responsive multi-framework masonry for **React 18/19**, **Vue 3**, **Svelte 5**, **Web Components**, and **Vanilla JS** — with scroll preservation, native CSS Grid Lanes enhancement, DOM virtualization, and lazy image loading.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-light.png">
  <img src="https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-light.png" alt="Interactive masonry playground with layout controls and a card grid">
</picture>

[Interactive Playground](https://blueheartsworkshop.github.io/masonry/) · [Storybook 11](https://blueheartsworkshop.github.io/masonry/storybook/)

- **One-pass packing.** CSS Grid places cards in DOM order. The JavaScript fallback closes vertical gaps with `margin-block-start` and supports RTL through logical CSS properties.
- **Scroll preservation.** During JavaScript packing, the engine compensates for a visible anchor card's movement in the window or an element scroll container.
- **Progressive enhancement.** `native="auto"` prefers CSS Grid Lanes, then CSS Masonry, then JavaScript packing.
- **Multi-framework parity & SSR.** Thin adapters for React, Vue 3, Svelte 5, and Web Components share a single framework-agnostic core and stylesheet. Browser observers start only after mount.
- **Container queries.** Use `@container masonry` to style cards based on the gallery's inline size.
- **Images with reserved space.** `MasonryImage` / `<bh-masonry-image>` uses `aspect-ratio`, a shared `IntersectionObserver` for lazy loading, and a skeleton followed by an image fade-in.
- **DOM virtualization & `content-visibility`.** Pass `virtual` (`overscan`, `estimatedItemHeight`) for absolute `translate3d` windowing on large feeds, or `contentVisibility` (`contain-intrinsic-size`) for lightweight off-screen deferral.
- **Pagination guard.** Pair `onReachEnd` / `@reachend` / `onreachend` / `masonry-reachend` with `loading` and `hasMore` to prevent duplicate fetches and expose `aria-busy` on the sentinel.
- **Zero runtime dependencies.** Framework packages declare only their host framework as a peer dependency; the core and Web Components packages have zero external dependencies.

![Standard CSS Grid leaves space under shorter cards. The JavaScript fallback calculates non-positive offsets to pack each column.](https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/packing-flow-en.svg)

## Packages

| Package                              | Target            | Exports                                                                                                                                            |
| ------------------------------------ | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@blueheartsworkshop/masonry`        | Core / Vanilla JS | `createMasonry`, `MasonryEngine`, `VirtualMasonryController`, `ScrollPreserver`, `observeLazyImage`, DOM helpers, TypeScript types, `./styles.css` |
| `@blueheartsworkshop/masonry-react`  | React 18 / 19     | `Masonry`, `MasonryImage`, all core exports, `./styles.css`                                                                                        |
| `@blueheartsworkshop/masonry-vue`    | Vue 3.5+          | `Masonry`, `MasonryImage`, all core exports, `./styles.css`                                                                                        |
| `@blueheartsworkshop/masonry-svelte` | Svelte 5          | `Masonry`, `MasonryImage`, all core exports, `./styles.css`                                                                                        |
| `@blueheartsworkshop/masonry-wc`     | Web Components    | `<bh-masonry>`, `<bh-masonry-image>`, `registerMasonryElements`, all core exports, `./styles.css`                                                  |

## Quick start

### React

```sh
pnpm add @blueheartsworkshop/masonry-react
```

```tsx
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-react";

export function Gallery({
  items,
}: {
  items: { id: string; src: string; alt: string; width: number; height: number }[];
}) {
  return (
    <Masonry
      items={items}
      getKey={(item) => item.id}
      minColumnWidth="14rem"
      gap="1rem"
      renderItem={(item) => <MasonryImage src={item.src} alt={item.alt} width={item.width} height={item.height} />}
    />
  );
}
```

### Vue 3

```sh
pnpm add @blueheartsworkshop/masonry-vue
```

```vue
<script setup lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-vue";
defineProps<{ items: { id: string; src: string; alt: string; width: number; height: number }[] }>();
</script>

<template>
  <Masonry :items="items" :item-key="(item) => item.id" min-column-width="14rem" gap="1rem">
    <template #item="{ item }">
      <MasonryImage :src="item.src" :alt="item.alt" :width="item.width" :height="item.height" />
    </template>
  </Masonry>
</template>
```

### Svelte 5

```sh
pnpm add @blueheartsworkshop/masonry-svelte
```

```svelte
<script lang="ts">
  import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";
  let { items } = $props();
</script>

<Masonry {items} key={(item) => item.id} minColumnWidth="14rem" gap="1rem">
  {#snippet item(card)}
    <MasonryImage src={card.src} alt={card.alt} width={card.width} height={card.height} />
  {/snippet}
</Masonry>
```

### Web Components

```sh
pnpm add @blueheartsworkshop/masonry-wc
```

```html
<script type="module">
  import "@blueheartsworkshop/masonry-wc";
  import "@blueheartsworkshop/masonry-wc/styles.css";
</script>

<bh-masonry min-column-width="14rem" gap="1rem">
  <article>Ridge trail</article>
  <article>Forest loop</article>
</bh-masonry>
```

### Vanilla JavaScript (Core)

```sh
pnpm add @blueheartsworkshop/masonry
```

```html
<div class="bh-masonry-wrapper">
  <div id="gallery" class="bh-masonry">
    <article>Ridge trail</article>
    <article>Forest loop</article>
  </div>
</div>
```

```js
import { createMasonry } from "@blueheartsworkshop/masonry";
import "@blueheartsworkshop/masonry/styles.css";

const engine = createMasonry(document.getElementById("gallery"), {
  onLayout: ({ columnCount, mode }) => console.log(columnCount, mode),
});

// Call engine.destroy() when unmounting.
```

Set `--masonry-columns` or `--masonry-min-col-width` on the grid to control its tracks. Use `--masonry-gap` for both axes, with `--masonry-row-gap` and `--masonry-col-gap` as per-axis overrides.

## Documentation

The Playground also supports right-to-left (RTL) layout. [RTL screenshot](https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-rtl.png)

- [API reference](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/api.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/api.ko.md))
- [Layout and scroll behavior](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/behavior.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/behavior.ko.md))
- [Comparison](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/comparison.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/comparison.ko.md))
- [Customization](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/customizing.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/customizing.ko.md))
- [Theming](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/theming.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/theming.ko.md))
- [Performance](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/performance.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/performance.ko.md))
- [Storybook](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/storybook.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/storybook.ko.md))
- [Troubleshooting](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/troubleshooting.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/troubleshooting.ko.md))
- [Releasing](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/releasing.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/releasing.ko.md))
- [Changelog](https://github.com/BlueHeartsWorkShop/masonry/blob/main/CHANGELOG.md) ([한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/CHANGELOG.ko.md))

## Development

Use Node 22 or later and `pnpm@12.29.0`. CI runs the following checks on Node 22 and 24. [CI workflow](https://github.com/BlueHeartsWorkShop/masonry/blob/main/.github/workflows/ci.yml)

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

## Engineering Note

Read the full architecture deep dive and design trade-offs on the engineering blog:

- [Filling Gaps in a Masonry Grid Without Losing Your Scroll Position](https://blueheartsworkshop.github.io/notes/masonry-layout-engine.html)

## License

[MIT](https://github.com/BlueHeartsWorkShop/masonry/blob/main/LICENSE)
