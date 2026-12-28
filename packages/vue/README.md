**English** | [한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/vue/README.ko.md)

# @blueheartsworkshop/masonry-vue

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-vue)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

Responsive masonry layout for Vue 3.5+, with CSS Grid Lanes progressive enhancement, scroll preservation, DOM virtualization, and lazy image loading. Typed props and slots support RTL galleries, Nuxt SSR, and large data sets.

## Features

- Native CSS Grid Lanes detection with JavaScript layout fallback.
- Preserve the visible scroll anchor when layout changes.
- Virtualize item arrays through the typed `item` slot.
- Lazy image loading with the `MasonryImage` component.
- RTL, resize observation, and reach-end event support.
- SSR-safe setup; browser observers attach after mount.

## Install

```sh
pnpm add @blueheartsworkshop/masonry-vue
# or
npm i @blueheartsworkshop/masonry-vue
```

Peer dependency: Vue 3.5+. **Styles:** auto-imported by `Masonry` and `MasonryImage`; no CSS import is required.

## Quick start

```vue
<script setup lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-vue";

interface Photo {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

const photos: Photo[] = [
  { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
  { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
];
</script>

<template>
  <Masonry :items="photos" :item-key="(photo: Photo) => photo.id" min-column-width="240px" gap="16px">
    <template #item="{ item }">
      <MasonryImage :src="item.src" :alt="item.alt" :width="item.width" :height="item.height" />
    </template>
  </Masonry>
</template>
```

## API

### `Masonry` props, slots, and events

| Name                                         | Type                                                    | Default / use                                  |
| -------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------- |
| `items`                                      | `readonly unknown[]`                                    | Item data for the `item` slot.                 |
| `itemKey`                                    | `(item: unknown, index: number) => string \| number`    | Stable virtual item key.                       |
| `#item`                                      | `{ item: unknown; index: number }`                      | Render each data item.                         |
| `#default`                                   | —                                                       | Direct child content when not using item data. |
| `#sentinel`                                  | —                                                       | Custom reach-end marker.                       |
| `columns`, `minColumnWidth`                  | `number`, `string`                                      | Track count or responsive minimum width.       |
| `gap`, `rowGap`, `columnGap`                 | `string`                                                | Grid spacing.                                  |
| `native`                                     | `"auto" \| "force" \| "off"`                            | `"auto"` native enhancement mode.              |
| `preserveScroll`, `scrollContainer`          | `"anchor" \| "none"`, `HTMLElement \| Window \| null`   | `"anchor"`; scroll root.                       |
| `dir`, `observeItemResize`                   | `"ltr" \| "rtl" \| "auto"`, `boolean`                   | Direction and resize tracking.                 |
| `virtual`, `overscan`, `estimatedItemHeight` | `boolean`, `number`, `number`                           | `false`, `300`, `280`.                         |
| `contentVisibility`, `intrinsicSize`         | `boolean \| "auto"`, `string`                           | Optional offscreen rendering optimization.     |
| `loading`, `hasMore`, `reachEndMargin`       | `boolean`, `boolean`, `string`                          | Infinite-scroll state and threshold.           |
| `@layout`, `@reachend`                       | `(metrics: MasonryLayoutMetrics) => void`, `() => void` | Layout and reach-end events.                   |

### `MasonryImage`

| Prop / event                           | Type                                             | Default / use                                               |
| -------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------- |
| `src`, `alt`                           | `string`                                         | Required image source and alternative text.                 |
| `width`, `height`, `aspectRatio`       | `number`, `number`, `string`                     | Reserve image space.                                        |
| `eager`, `fetchpriority`, `rootMargin` | `boolean`, `"high" \| "low" \| "auto"`, `string` | Eager load, fetch priority, lazy threshold (`"200px 0px"`). |
| `sizes`, `srcset`                      | `string`                                         | Responsive image source hints.                              |
| `@load`, `@error`                      | `() => void`                                     | Image completion events.                                    |

## Links

- [Interactive Playground](https://blueheartsworkshop.github.io/masonry/) · [API Docs](https://blueheartsworkshop.github.io/masonry/docs/api/) · [Troubleshooting](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- Sibling packages: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [Monorepo](https://github.com/BlueHeartsWorkShop/masonry)
