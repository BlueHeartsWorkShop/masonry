**English** | [한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/react/README.ko.md)

# @blueheartsworkshop/masonry-react

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-react)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

Responsive masonry layout for React 18 and 19, with CSS Grid Lanes progressive enhancement, scroll preservation, DOM virtualization, and lazy image loading. TypeScript props support RTL, SSR-safe rendering, and galleries built from children or typed item data.

## Features

- Native CSS Grid Lanes detection with JavaScript layout fallback.
- Keep the visible scroll anchor stable as item heights change.
- Virtualize large typed collections with `items` and `renderItem`.
- Load images near the viewport with `MasonryImage`.
- RTL support, resize observation, and reach-end callbacks.
- SSR-compatible markup with browser observers started after mount.

## Install

```sh
pnpm add @blueheartsworkshop/masonry-react
# or
npm i @blueheartsworkshop/masonry-react
```

Peer dependency: React 18 or 19 (`react` and `react-dom`). **Styles:** auto-imported by `Masonry` and `MasonryImage`; no CSS import is required.

## Quick start

```tsx
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-react";

type Photo = { id: string; src: string; alt: string; width: number; height: number };
const photos: Photo[] = [
  { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
  { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
];

export function Gallery() {
  return (
    <Masonry<Photo> items={photos} getKey={(photo) => photo.id} minColumnWidth="240px" gap="16px">
      {photos.map((photo) => (
        <MasonryImage key={photo.id} {...photo} />
      ))}
    </Masonry>
  );
}
```

For virtual rendering, provide `items`, `getKey`, and `renderItem`; child mode above renders the supplied children directly.

## API

### `Masonry<T>` props

| Prop                                                                   | Type                                                        | Default / use                                |
| ---------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------- |
| `children`                                                             | `React.ReactNode`                                           | Direct child items.                          |
| `items`                                                                | `readonly T[]`                                              | Data source for virtual rendering.           |
| `getKey`                                                               | `(item: T, index: number) => string \| number`              | Stable item key.                             |
| `renderItem`                                                           | `(item: T, index: number) => React.ReactNode`               | Required with `items` for virtualization.    |
| `columns`, `minColumnWidth`                                            | `number`, `string`                                          | Explicit tracks or responsive minimum width. |
| `gap`, `rowGap`, `columnGap`                                           | `string`                                                    | Grid spacing.                                |
| `native`                                                               | `"auto" \| "force" \| "off"`                                | `"auto"` native enhancement mode.            |
| `preserveScroll`                                                       | `"anchor" \| "none"`                                        | `"anchor"`.                                  |
| `scrollContainer`, `dir`                                               | `HTMLElement \| Window \| null`, `"ltr" \| "rtl" \| "auto"` | Scroll root and direction.                   |
| `virtual`, `overscan`, `estimatedItemHeight`                           | `boolean`, `number`, `number`                               | `false`, `300`, `280`.                       |
| `onLayout`, `onReachEnd`                                               | `(metrics: MasonryLayoutMetrics) => void`, `() => void`     | Layout and infinite-scroll callbacks.        |
| `loading`, `hasMore`, `reachEndMargin`, `sentinel`                     | `boolean`, `boolean`, `string`, `React.ReactNode`           | Reach-end state and sentinel.                |
| `contentVisibility`, `intrinsicSize`, `observeItemResize`, `className` | `boolean \| "auto"`, `string`, `boolean`, `string`          | Rendering, observation, and wrapper options. |
| `ref`                                                                  | `MasonryHandle`                                             | Exposes `relayout()`.                        |

### `MasonryImage` props

| Prop                                   | Type                                             | Default / use                                                   |
| -------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| `src`, `alt`                           | `string`                                         | Required image source and alternative text.                     |
| `width`, `height`, `aspectRatio`       | `number`, `number`, `string`                     | Reserve image space.                                            |
| `eager`, `fetchPriority`, `rootMargin` | `boolean`, `"high" \| "low" \| "auto"`, `string` | Eager load, fetch priority, and lazy threshold (`"200px 0px"`). |
| `sizes`, `srcSet`, `className`         | `string`, `string`, `string`                     | Responsive source and wrapper class.                            |
| `onLoad`, `onError`                    | `() => void`                                     | Image completion callbacks.                                     |

## Links

- [Interactive Playground](https://blueheartsworkshop.github.io/masonry/) · [API Docs](https://blueheartsworkshop.github.io/masonry/docs/api/) · [Troubleshooting](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- Sibling packages: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [Monorepo](https://github.com/BlueHeartsWorkShop/masonry)
