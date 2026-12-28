**English** | [한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/svelte/README.ko.md)

# @blueheartsworkshop/masonry-svelte

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-svelte)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

Responsive masonry layout for Svelte 5, with CSS Grid Lanes progressive enhancement, scroll preservation, DOM virtualization, and lazy image loading. Runes and typed snippets support RTL, SvelteKit SSR, and data-driven galleries.

## Features

- Native CSS Grid Lanes detection with JavaScript layout fallback.
- Keep the visible scroll anchor stable through layout changes.
- Virtualize typed item collections with keyed snippets.
- Lazy image loading with `MasonryImage`.
- RTL, resize tracking, and reach-end callbacks.
- SSR-safe component setup for SvelteKit routes.

## Install

```sh
pnpm add @blueheartsworkshop/masonry-svelte
# or
npm i @blueheartsworkshop/masonry-svelte
```

Peer dependency: Svelte 5. **Styles:** auto-imported by `Masonry` and `MasonryImage`; no CSS import is required.

## Quick start

```svelte
<script lang="ts">
  import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";

  type Photo = { id: string; src: string; alt: string; width: number; height: number };
  let photos: Photo[] = $state([
    { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
    { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
  ]);
</script>

<Masonry items={photos} key={(photo) => photo.id} minColumnWidth="240px" gap="16px">
  {#snippet item(photo: Photo)}
    <MasonryImage src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
  {/snippet}
</Masonry>
```

## API

### `Masonry<T>` props and snippets

| Name                                         | Type                                                    | Default / use                                 |
| -------------------------------------------- | ------------------------------------------------------- | --------------------------------------------- |
| `items`                                      | `T[]`                                                   | Data source for virtual rendering.            |
| `key`                                        | `(item: T, index: number) => string \| number`          | Stable item key.                              |
| `item` snippet                               | `Snippet<[T, number]>`                                  | Render each data item; needed with `virtual`. |
| `children` snippet                           | `Snippet`                                               | Direct child content.                         |
| `columns`, `minColumnWidth`                  | `number`, `string`                                      | Track count or responsive minimum width.      |
| `gap`, `rowGap`, `columnGap`                 | `string`                                                | Grid spacing.                                 |
| `native`                                     | `"auto" \| "force" \| "off"`                            | `"auto"` native enhancement mode.             |
| `preserveScroll`, `scrollContainer`          | `"anchor" \| "none"`, `HTMLElement \| Window \| null`   | `"anchor"`; scroll root.                      |
| `dir`, `observeItemResize`                   | `"ltr" \| "rtl" \| "auto"`, `boolean`                   | Direction and resize tracking.                |
| `virtual`, `overscan`, `estimatedItemHeight` | `boolean`, `number`, `number`                           | `false`, `300`, `280`.                        |
| `contentVisibility`, `intrinsicSize`         | `boolean \| "auto"`, `string`                           | Optional offscreen rendering optimization.    |
| `loading`, `hasMore`, `reachEndMargin`       | `boolean`, `boolean`, `string`                          | Infinite-scroll state and threshold.          |
| `sentinel` snippet                           | `Snippet`                                               | Custom reach-end marker.                      |
| `onlayout`, `onreachend`                     | `(metrics: MasonryLayoutMetrics) => void`, `() => void` | Layout and reach-end callbacks.               |

### `MasonryImage`

| Prop                                   | Type                                             | Default / use                                               |
| -------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------- |
| `src`, `alt`                           | `string`                                         | Required image source and alternative text.                 |
| `width`, `height`, `aspectRatio`       | `number`, `number`, `string`                     | Reserve image space.                                        |
| `eager`, `fetchpriority`, `rootMargin` | `boolean`, `"high" \| "low" \| "auto"`, `string` | Eager load, fetch priority, lazy threshold (`"200px 0px"`). |
| `sizes`, `srcset`, `class`             | `string`                                         | Responsive sources and wrapper class.                       |
| `onload`, `onerror`                    | `() => void`                                     | Image completion callbacks.                                 |

## Links

- [Interactive Playground](https://blueheartsworkshop.github.io/masonry/) · [API Docs](https://blueheartsworkshop.github.io/masonry/docs/api/) · [Troubleshooting](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- Sibling packages: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [Monorepo](https://github.com/BlueHeartsWorkShop/masonry)
