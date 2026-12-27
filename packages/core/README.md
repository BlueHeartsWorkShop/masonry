# @blueheartsworkshop/masonry

Framework-agnostic responsive masonry engine with native CSS Grid Lanes enhancement, scroll preservation, DOM virtualization, and lazy image loading.

## Install

```bash
pnpm add @blueheartsworkshop/masonry
```

## Quick Start

```ts
import { createMasonry } from "@blueheartsworkshop/masonry";
import "@blueheartsworkshop/masonry/styles.css";

const masonry = createMasonry(document.querySelector(".bh-masonry")!);
```

See the [monorepo README](https://github.com/BlueHeartsWorkShop/masonry#readme) for React, Vue 3, Svelte 5, and Web Components adapters and full documentation.
