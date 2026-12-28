**English** | [한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/core/README.ko.md)

# @blueheartsworkshop/masonry

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry)](https://www.npmjs.com/package/@blueheartsworkshop/masonry) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

A framework-agnostic responsive masonry layout engine with CSS Grid Lanes progressive enhancement, scroll preservation, DOM virtualization, and lazy image loading. It supports RTL, SSR-safe imports, and plain DOM integration without runtime dependencies.

## Features

- Native CSS Grid Lanes detection with JavaScript layout fallback.
- Preserve the visible scroll anchor as item sizes or layout change.
- Virtual window calculation and measured item height tracking.
- IntersectionObserver helper for lazy image activation.
- Logical CSS properties and RTL-aware virtual layout.
- Resize and mutation observers with explicit engine cleanup.

## Install

```sh
pnpm add @blueheartsworkshop/masonry
# or
npm i @blueheartsworkshop/masonry
```

**Styles:** manual import required. Import `@blueheartsworkshop/masonry/styles.css` once in your application entry point.

## Quick start

```ts
import { createMasonry, type MasonryOptions } from "@blueheartsworkshop/masonry";
import "@blueheartsworkshop/masonry/styles.css";

const container = document.querySelector<HTMLElement>("#gallery");
if (!container) throw new Error("Gallery element not found");

const options: MasonryOptions = {
  native: "auto",
  preserveScroll: "anchor",
  onLayout: ({ columnCount, itemCount, mode }) => {
    console.info(`${itemCount} items in ${columnCount} columns (${mode})`);
  },
};

const masonry = createMasonry(container, options);
// Call after application-driven updates when observeMutations is disabled.
masonry.refresh();
// Call when the gallery is removed.
// masonry.destroy();
```

## API

| Export                                                                | Purpose                                                                                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `createMasonry(container, options?)`                                  | Create a `MasonryEngine` for an existing element.                                                                   |
| `MasonryEngine`                                                       | `layout()`, `scheduleLayout()`, `refresh()`, `destroy()`, `getMetrics()`.                                           |
| `MasonryOptions`                                                      | `native`, `preserveScroll`, `scrollContainer`, `itemSelector`, `observeMutations`, `observeItemResize`, `onLayout`. |
| `MasonryLayoutMetrics`                                                | `columnCount`, `itemCount`, `mode` (`native`, `js`, `virtual`), optional `renderedCount` and `totalHeight`.         |
| `computeMasonryOffsets(heights, colCount, rowGap)`                    | Compute vertical offsets for measured DOM item heights.                                                             |
| `VirtualMasonryController`                                            | Track measured heights and compute a virtual visible window.                                                        |
| `computeVirtualLayout`, `sliceVirtualWindow`, `resolveColumnGeometry` | Low-level virtual layout helpers.                                                                                   |
| `observeLazyImage(element, onEnter, options?)`                        | Observe an element until it enters the configured viewport.                                                         |
| `detectNativeMasonry()`, `shouldUseNativeMasonry(mode?)`              | Inspect native masonry support and mode selection.                                                                  |
| `ScrollPreserver`, `MasonryOptions`, `VirtualMasonryOptions`          | Scroll and layout types exported from the package root.                                                             |

### `MasonryOptions` defaults

| Option                                   | Type                                      | Default        |
| ---------------------------------------- | ----------------------------------------- | -------------- |
| `native`                                 | `"auto" \| "force" \| "off"`              | `"auto"`       |
| `preserveScroll`                         | `"anchor" \| "none"`                      | `"anchor"`     |
| `scrollContainer`                        | `HTMLElement \| Window \| null`           | `window`       |
| `itemSelector`                           | `string`                                  | `":scope > *"` |
| `observeMutations` / `observeItemResize` | `boolean`                                 | `true`         |
| `onLayout`                               | `(metrics: MasonryLayoutMetrics) => void` | —              |

## Links

- [Interactive Playground](https://blueheartsworkshop.github.io/masonry/) · [API Docs](https://blueheartsworkshop.github.io/masonry/docs/api/) · [Troubleshooting](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- Sibling packages: [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [Monorepo](https://github.com/BlueHeartsWorkShop/masonry)
