**English** | [한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/wc/README.ko.md)

# @blueheartsworkshop/masonry-wc

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-wc)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

Framework-agnostic responsive masonry Web Components with CSS Grid Lanes progressive enhancement, scroll preservation, DOM virtualization, and lazy image loading. Use `<bh-masonry>` in SSR-rendered HTML or any client framework, with RTL and TypeScript support.

## Features

- Native CSS Grid Lanes detection with JavaScript layout fallback.
- Preserve scroll position around the visible content during updates.
- Virtualize typed item data with a render callback.
- Load images near the viewport with `<bh-masonry-image>`.
- RTL, resize observation, and reach-end events.
- SSR-safe module import and automatic custom element registration.

## Install

```sh
pnpm add @blueheartsworkshop/masonry-wc
# or
npm i @blueheartsworkshop/masonry-wc
```

**Styles:** auto-imported when the package entry point is imported; no CSS import is required. The package registers both custom elements automatically and exports `registerMasonryElements()` for explicit re-registration.

## Quick start

```ts
import "@blueheartsworkshop/masonry-wc";
import type { BhMasonryElement } from "@blueheartsworkshop/masonry-wc";

interface Photo {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

const gallery = document.querySelector<BhMasonryElement<Photo>>("bh-masonry");
if (!gallery) throw new Error("Gallery element not found");

gallery.items = [
  { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
  { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
];
gallery.keyFn = (photo) => photo.id;
gallery.renderItem = (photo) => {
  const image = document.createElement("bh-masonry-image");
  image.setAttribute("src", photo.src);
  image.setAttribute("alt", photo.alt);
  image.setAttribute("width", String(photo.width));
  image.setAttribute("height", String(photo.height));
  return image;
};
gallery.setAttribute("virtual", "");
gallery.setAttribute("min-column-width", "240px");
gallery.setAttribute("gap", "16px");
```

Use `gallery.relayout()` after external geometry changes. Without `virtual`, child nodes are laid out directly.

## API

### `<bh-masonry>` attributes and properties

| Name                                               | Type                                                                       | Default / use                                                   |
| -------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `columns`                                          | number attribute                                                           | Explicit column count.                                          |
| `min-column-width`, `gap`, `row-gap`, `column-gap` | string attributes                                                          | Responsive track minimum and spacing.                           |
| `native`                                           | `"auto" \| "force" \| "off"` attribute                                     | `"auto"` enhancement mode.                                      |
| `preserve-scroll`                                  | `"anchor" \| "none"` attribute                                             | `"anchor"`.                                                     |
| `scrollContainer`                                  | `HTMLElement \| Window \| null` property                                   | Custom scroll root.                                             |
| `dir`, `observe-item-resize`                       | `"ltr" \| "rtl" \| "auto"`, boolean attribute                              | Direction and resize tracking.                                  |
| `virtual`, `overscan`, `estimated-item-height`     | boolean, number, number attributes                                         | Virtual window controls (`300`, `280`).                         |
| `items`                                            | `readonly T[]` property                                                    | Data for virtual rendering.                                     |
| `keyFn`                                            | `(item: T, index: number) => string \| number` property                    | Stable item key.                                                |
| `renderItem`                                       | `(item: T, index: number) => Node \| string \| null \| undefined` property | Create each virtual item.                                       |
| `loading`, `has-more`, `reach-end-margin`          | boolean, boolean, string attributes                                        | Infinite-scroll state and threshold.                            |
| `relayout()`                                       | method                                                                     | Re-read geometry and update layout.                             |
| `masonry-layout`                                   | bubbling, composed event; `detail: MasonryLayoutMetrics`                   | Fired after layout metrics update.                              |
| `masonry-reachend`                                 | bubbling, composed event                                                   | Fired when the sentinel enters range and `has-more` is enabled. |

### `<bh-masonry-image>` attributes

| Attribute                               | Type                                         | Default / use                                               |
| --------------------------------------- | -------------------------------------------- | ----------------------------------------------------------- |
| `src`, `alt`                            | string                                       | Image source and alternative text.                          |
| `width`, `height`, `aspect-ratio`       | number, number, string                       | Reserve image space.                                        |
| `eager`, `fetchpriority`, `root-margin` | boolean, `"high" \| "low" \| "auto"`, string | Eager load, fetch priority, lazy threshold (`"200px 0px"`). |
| `sizes`, `srcset`                       | string                                       | Responsive image hints.                                     |
| `image-load`, `image-error`             | bubbling, composed events                    | Image completion events.                                    |

## Links

- [Interactive Playground](https://blueheartsworkshop.github.io/masonry/) · [API Docs](https://blueheartsworkshop.github.io/masonry/docs/api/) · [Troubleshooting](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- Sibling packages: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte)
- [Monorepo](https://github.com/BlueHeartsWorkShop/masonry)
